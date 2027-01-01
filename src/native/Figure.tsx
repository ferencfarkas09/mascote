import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, G, Path, RadialGradient, Stop, SvgXml } from 'react-native-svg';
import { getCustomCharacter } from '../core/custom';
import { buildScene, describeFigure } from '../core/scene';
import type { SceneNode } from '../core/scene';
import type { Locale, Mood, Variant } from '../core/types';

export interface FigureViewProps {
  character: string;
  color?: string;
  accent?: string;
  variant: Variant;
  mood: Mood;
  size: number;
  locale: Locale;
  /** Breathes and blinks. */
  moving: boolean;
  onPress?: () => void;
  pressLabel?: string;
}

/** Follows the system setting. Starts as true, so nothing moves before the answer is in. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (value) => alive && setReduced(value),
      () => alive && setReduced(false),
    );
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      alive = false;
      subscription?.remove();
    };
  }, []);
  return reduced;
}

const draw = (nodes: readonly SceneNode[]): ReactNode[] =>
  nodes.map((node, key) => {
    // `line` caps and joins are repeated here: groups do not pass them on everywhere.
    if (node.tag === 'ellipse') {
      const { tag, ...props } = node;
      return <Ellipse key={key} {...props} />;
    }
    const { tag, ...props } = node;
    return <Path key={key} strokeLinecap="round" strokeLinejoin="round" {...props} />;
  });

function useBlink(moving: boolean): boolean {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (!moving) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const open = () => {
      setClosed(false);
      timer = setTimeout(close, 3_200 + Math.random() * 2_600);
    };
    const close = () => {
      setClosed(true);
      timer = setTimeout(open, 130);
    };
    timer = setTimeout(close, 2_400);
    return () => {
      clearTimeout(timer);
      setClosed(false);
    };
  }, [moving]);
  return closed;
}

export const FigureView = memo(function FigureView(props: FigureViewProps) {
  const { character, color, accent, variant, mood, size, locale, moving, onPress, pressLabel } = props;
  const idPrefix = `m${useId().replace(/[^\w-]/g, '')}`;
  const blink = useBlink(moving);
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!moving) return undefined;
    const swing = (toValue: number) =>
      Animated.timing(bob, { toValue, duration: 1_700, easing: Easing.inOut(Easing.quad), useNativeDriver: true, isInteraction: false });
    const loop = Animated.loop(Animated.sequence([swing(1), swing(0)]));
    loop.start();
    return () => {
      loop.stop();
      bob.setValue(0);
    };
  }, [moving, bob]);

  const own = getCustomCharacter(character);
  const drawing = useMemo(
    () => own?.draw({ mood, variant, blink, look: { x: 0, y: 0 }, color, accent, idPrefix }),
    [own, color, accent, variant, mood, blink, idPrefix],
  );
  const scene = useMemo(
    () => (own ? null : buildScene({ character, color, accent, variant, mood, blink, idPrefix })),
    [own, character, color, accent, variant, mood, blink, idPrefix],
  );
  const label = describeFigure(character, locale);
  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.03] });

  const layer = (markup: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${markup}</svg>`;
  const builtIn = ({ gradients, shadow, body, face }: NonNullable<typeof scene>) => (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}>
        <Defs>{gradients.filter(({ id }) => id.endsWith('-dark')).map(toGradient)}</Defs>
        {draw([shadow])}
      </Svg>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>{gradients.map(toGradient)}</Defs>
          {draw(body)}
          <G transform={face.transform}>
            {draw(face.under)}
            {draw(face.eyes)}
            {draw(face.over)}
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
  const picture = scene ? (
    builtIn(scene)
  ) : (
    <View style={{ width: size, height: size }} pointerEvents="none">
      {Boolean(drawing!.shadow) && <SvgXml xml={layer(drawing!.shadow!)} width={size} height={size} style={StyleSheet.absoluteFill} />}
      <Animated.View style={{ transform: [{ translateY }] }}>
        <SvgXml xml={layer(drawing!.body)} width={size} height={size} />
      </Animated.View>
    </View>
  );

  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${pressLabel}`} onPress={onPress}>
      {picture}
    </Pressable>
  ) : (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      {picture}
    </View>
  );
});

const toGradient = ({ id, cx, cy, r, userSpace, stops }: ReturnType<typeof buildScene>['gradients'][number]) => (
  <RadialGradient key={id} id={id} cx={cx} cy={cy} rx={r} ry={r} fx={cx} fy={cy} gradientUnits={userSpace ? 'userSpaceOnUse' : 'objectBoundingBox'}>
    {stops.map(([offset, stopColor, stopOpacity]) => (
      <Stop key={offset} offset={offset} stopColor={stopColor} stopOpacity={stopOpacity ?? 1} />
    ))}
  </RadialGradient>
);

export interface BubbleProps {
  text: string;
  color: string;
  textColor: string;
  maxWidth: number;
  /** Distance of the tail from the left or right end, centred, or pointing right at a figure beside the bubble. */
  tail: { left?: number; right?: number } | 'center' | 'beside';
  closeLabel: string;
  onClose?: () => void;
}

export function Bubble({ text, color, textColor, maxWidth, tail, closeLabel, onClose }: BubbleProps) {
  return (
    <View style={[styles.bubble, { backgroundColor: color, maxWidth }, onClose && styles.closable, tail === 'beside' && styles.beside]} accessibilityLiveRegion="polite">
      <Text style={[styles.text, { color: textColor }]}>{text}</Text>
      {onClose && (
        <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} style={styles.close}>
          <Svg width={16} height={16} viewBox="0 0 20 20">
            <Path d="M4 4L16 16M16 4L4 16" stroke={textColor} strokeWidth={2.5} strokeLinecap="round" />
          </Svg>
        </Pressable>
      )}
      {tail === 'beside' ? (
        <View style={[styles.tailBeside, { borderLeftColor: color }]} />
      ) : (
        <View pointerEvents="none" style={[styles.edge, tail === 'center' ? styles.centered : tail.left === undefined ? { alignItems: 'flex-end', right: tail.right } : { left: tail.left }]}>
          <View style={[styles.tail, { borderTopColor: color }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingVertical: 12, paddingHorizontal: 18, marginBottom: 10 },
  closable: { paddingVertical: 4, paddingRight: 4 },
  text: { flexShrink: 1, fontSize: 16, lineHeight: 22, fontWeight: '600', paddingVertical: 2 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  beside: { flexShrink: 1, marginBottom: 42, marginRight: 12 },
  // As wide as the bubble, so the tail can be centred without percentages.
  edge: { position: 'absolute', left: 0, right: 0, bottom: -9 },
  centered: { alignItems: 'center' },
  tail: { width: 0, height: 0, borderTopWidth: 10, borderLeftWidth: 10, borderRightWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  tailBeside: { position: 'absolute', right: -9, bottom: 14, width: 0, height: 0, borderLeftWidth: 10, borderTopWidth: 10, borderBottomWidth: 10, borderTopColor: 'transparent', borderBottomColor: 'transparent' },
});
