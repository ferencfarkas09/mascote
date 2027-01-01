import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Keyboard, StyleSheet, useWindowDimensions, View } from 'react-native';
import { errorText, isMovingOn } from '../core/errors';
import { messagesIn } from '../core/messages';
import { DEFAULTS, withDefaults } from '../core/props';
import { textsFor } from '../core/templates';
import type { Position } from '../core/types';
import { fixedText, useCharacter, useErrorList, usePeek, useTalk } from '../shared/hooks';
import type { Resolved } from '../shared/hooks';
import { firstTarget, isInUse, watchFields } from './fields';
import type { Box, Measurable, NativeTarget } from './fields';
import { Bubble, FigureView, useReducedMotion } from './Figure';
import { useDefaults } from './provider';
import type { MascoteProps } from './types';

type ViewProps = Resolved<MascoteProps> & { moving: boolean };

const LEAVING = 260;
const FIXED_FOR = 2_600;
const MARGIN = 16;

/** A friendly mascot that stands by, drops in, or points at the field that needs attention. */
export function Mascote(props: MascoteProps) {
  const settings = withDefaults(withDefaults(DEFAULTS, useDefaults()), props);
  const character = useCharacter(settings.character);
  const reduced = useReducedMotion();

  if (!settings.enabled) return null;
  const view = { ...settings, character, moving: settings.animated && !reduced } as ViewProps;
  if (settings.mode === 'peek') return <PeekMode {...view} />;
  if (settings.mode === 'form') return <FormMode {...view} />;
  return <InlineMode {...view} />;
}

const figureProps = ({ character, color, accent, variant, mood, size, locale, moving }: ViewProps) =>
  ({ character, color, accent, variant, mood, size, locale, moving });

const bubbleProps = ({ bubbleColor, bubbleTextColor, locale }: ViewProps) =>
  ({ color: bubbleColor, textColor: bubbleTextColor, closeLabel: textsFor(locale).labels.close });

function InlineMode(props: ViewProps) {
  const { character, message, messages, size, style, locale, onDismiss } = props;
  const { width } = useWindowDimensions();
  const texts = messagesIn(messages, locale);
  const talks = message === undefined && Boolean(texts?.length);
  const { said, next } = useTalk(texts, talks);
  const text = message ?? said?.text;
  return (
    <View style={[styles.inline, style]}>
      {Boolean(text) && <Bubble {...bubbleProps(props)} text={text!} tail="center" maxWidth={Math.min(280, width - 2 * MARGIN)} onClose={onDismiss} />}
      {character ? (
        <FigureView
          {...figureProps(props)}
          mood={said && props.mood === 'idle' ? (said.mood ?? 'wave') : props.mood}
          onPress={talks ? next : undefined}
          pressLabel={textsFor(locale).labels.another}
        />
      ) : (
        <View style={{ width: size, height: size }} />
      )}
    </View>
  );
}

const ALIGN: Record<Position, 'flex-start' | 'center' | 'flex-end'> = { left: 'flex-start', center: 'center', right: 'flex-end' };

function PeekMode(props: ViewProps) {
  const { moving, position, size, style, locale, onDismiss, bottomInset = 0 } = props;
  const { width } = useWindowDimensions();
  const { visit, leaving, peek } = usePeek(props, () => AppState.currentState !== 'background', () => (moving ? LEAVING : 0));
  const rise = useRef(new Animated.Value(0)).current;
  const here = Boolean(visit);

  useEffect(() => {
    const toValue = here && !leaving ? 1 : 0;
    if (!moving) {
      rise.setValue(toValue);
      return undefined;
    }
    const animation = toValue
      ? Animated.spring(rise, { toValue, friction: 7, tension: 50, useNativeDriver: true })
      : Animated.timing(rise, { toValue, duration: LEAVING, easing: Easing.in(Easing.quad), useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [here, leaving, moving, rise]);

  // iOS has no live regions.
  const text = visit?.text;
  useEffect(() => {
    if (text) AccessibilityInfo.announceForAccessibility(text);
  }, [text]);

  if (!visit) return null;
  const tail = position === 'center' ? 'center' : { [position]: size / 2 - 10 };
  return (
    <View pointerEvents="box-none" style={[styles.peek, { bottom: bottomInset, alignItems: ALIGN[position] }, style]}>
      <Animated.View
        pointerEvents="box-none"
        style={{
          alignItems: ALIGN[position],
          marginBottom: -size * 0.2,
          transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [size * 2 + bottomInset, 0] }) }],
        }}
      >
        <Bubble
          {...bubbleProps(props)}
          text={visit.text}
          tail={tail}
          maxWidth={Math.min(280, width - 2 * MARGIN)}
          onClose={() => {
            peek.current?.dismiss();
            onDismiss?.();
          }}
        />
        <FigureView
          {...figureProps(props)}
          mood={visit.mood ?? (props.mood === 'idle' ? 'wave' : props.mood)}
          onPress={() => peek.current?.next()}
          pressLabel={textsFor(locale).labels.another}
        />
      </Animated.View>
    </View>
  );
}

interface Guide extends NativeTarget {
  fixed?: boolean;
}

function FormMode(props: ViewProps) {
  const { errors, moving, size, style, locale, onDismiss } = props;
  const { width } = useWindowDimensions();
  const list = useErrorList(errors);
  const layer = useRef<Measurable | null>(null);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [origin, setOrigin] = useState<Pick<Box, 'x' | 'y'> | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const previous = useRef<NativeTarget | null>(null);
  const hop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let run = 0;
    let frame = 0;
    if (!list.length) {
      const before = previous.current;
      previous.current = null;
      setDismissed(false);
      setGuide(before && { ...before, fixed: true });
      if (!before) return undefined;
      const timer = setTimeout(() => setGuide(null), FIXED_FOR);
      return () => clearTimeout(timer);
    }
    const locate = async () => {
      const current = ++run;
      layer.current?.measureInWindow((x, y) => setOrigin((now) => (now?.x === x && now.y === y ? now : { x, y })));
      const target = (await firstTarget(list)) ?? null;
      if (current !== run) return;
      const before = previous.current;
      // Someone may still be typing in the field that is right by now. Moving on would cover it.
      if (before && isMovingOn(before.error, target?.error, list) && isInUse(before.error.name)) return setGuide(null);
      previous.current = target;
      setGuide((now) => (JSON.stringify(now) === JSON.stringify(target) ? now : target));
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => void locate());
    };
    schedule();
    const stop = watchFields(schedule);
    const keyboard = (['keyboardDidShow', 'keyboardDidHide'] as const).map((event) => Keyboard.addListener(event, schedule));
    // Scrolling fires no event outside the scroll view, so the position is checked now and then.
    const timer = setInterval(schedule, 250);
    return () => {
      run = -1;
      cancelAnimationFrame(frame);
      stop();
      keyboard.forEach((listener) => listener.remove());
      clearInterval(timer);
    };
  }, [list]);

  const name = guide?.error.name;
  useEffect(() => {
    if (!name || !moving) return undefined;
    hop.setValue(0);
    const animation = Animated.spring(hop, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [name, moving, hop]);

  const text = guide && (guide.fixed ? fixedText(guide.error.name, locale) : errorText(guide.error, guide.label, locale));
  useEffect(() => {
    if (text && !dismissed) AccessibilityInfo.announceForAccessibility(text);
  }, [text, dismissed]);

  const close = useCallback(() => {
    setDismissed(true);
    onDismiss?.();
  }, [onDismiss]);

  const attach = useCallback((node: Measurable | null) => {
    layer.current = node;
  }, []);

  const box = guide?.box;
  const x = box && origin ? box.x - origin.x : 0;
  const y = box && origin ? box.y - origin.y : 0;
  const above = y >= size;
  return (
    <View ref={attach} collapsable={false} pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.form, style]}>
      {guide && box && origin && text && !dismissed && (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.spot,
            { left: Math.max(MARGIN, x), width: Math.min(box.width, width - 2 * MARGIN) },
            // Sits on the field's top edge, or hangs below when there is no room above it.
            above ? { top: y + size * 0.07 - SPOT, height: SPOT } : { top: y + box.height + 6 },
            { transform: [{ translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
          ]}
        >
          <Bubble
            {...bubbleProps(props)}
            text={text}
            tail="beside"
            maxWidth={300}
            onClose={close}
          />
          <FigureView {...figureProps(props)} mood={guide.fixed ? 'happy' : 'worried'} />
        </Animated.View>
      )}
    </View>
  );
}

/** Tall enough for a long text; the row is aligned to its bottom. */
const SPOT = 420;

const styles = StyleSheet.create({
  inline: { alignItems: 'center' },
  peek: { position: 'absolute', left: MARGIN, right: MARGIN, zIndex: 1000, elevation: 1000 },
  form: { zIndex: 1000, elevation: 1000 },
  spot: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end' },
});
