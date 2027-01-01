import { createElement, memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { getCustomCharacter } from '../core/custom';
import { buildScene, describeFigure } from '../core/scene';
import type { SceneNode } from '../core/scene';
import type { Locale, Look, Mood, Variant } from '../core/types';
import { followPointer, tilt } from '../dom/pointer';
import { prefersReducedMotion } from '../dom/styles';

export interface FigureViewProps {
  character: string;
  color?: string;
  accent?: string;
  variant: Variant;
  mood: Mood;
  size: number;
  locale: Locale;
  follow?: boolean;
  /** Turns the figure into a button. */
  onPress?: () => void;
  pressLabel?: string;
}

const draw = (nodes: readonly SceneNode[]): ReactNode[] => nodes.map(({ tag, ...props }, index) => createElement(tag, { key: index, ...props }));

const STILL: Look = { x: 0, y: 0 };

export const FigureView = memo(function FigureView(props: FigureViewProps) {
  const { character, color, accent, variant, mood, size, locale, follow, onPress, pressLabel } = props;
  const idPrefix = `m${useId().replace(/[^\w-]/g, '')}`;
  const ref = useRef<HTMLElement | null>(null);
  const [look, setLook] = useState(STILL);

  useEffect(() => {
    if (!follow || !ref.current || prefersReducedMotion()) return undefined;
    const stop = followPointer(ref.current, setLook);
    return () => {
      stop();
      setLook(STILL);
    };
  }, [follow]);

  const own = getCustomCharacter(character);
  const drawing = useMemo(
    () => own?.draw({ mood, variant, look, blink: false, color, accent, idPrefix }),
    [own, color, accent, variant, mood, look, idPrefix],
  );
  const scene = useMemo(
    () => (own ? null : buildScene({ character, color, accent, variant, mood, look, idPrefix })),
    [own, character, color, accent, variant, mood, look, idPrefix],
  );
  const label = describeFigure(character, locale);
  const frame = {
    viewBox: '0 0 200 200',
    'aria-hidden': true,
    focusable: 'false',
    style: variant === '3d' ? { transform: tilt(look) } : undefined,
  } as const;

  const builtIn = ({ gradients, shadow, body, face }: NonNullable<typeof scene>) => (
    <svg {...frame}>
      {gradients.length > 0 && (
        <defs>
          {gradients.map(({ id, cx, cy, r, userSpace, stops }) => (
            <radialGradient key={id} id={id} cx={cx} cy={cy} r={r} gradientUnits={userSpace ? 'userSpaceOnUse' : undefined}>
              {stops.map(([offset, stopColor, stopOpacity]) => (
                <stop key={offset} offset={offset} stopColor={stopColor} stopOpacity={stopOpacity} />
              ))}
            </radialGradient>
          ))}
        </defs>
      )}
      {draw([shadow])}
      <g className="mascote-bob" strokeLinecap="round" strokeLinejoin="round">
        {draw(body)}
        <g transform={face.transform}>
          {draw(face.under)}
          <g className="mascote-eyes">{draw(face.eyes)}</g>
          {draw(face.over)}
        </g>
      </g>
    </svg>
  );
  const picture = scene ? (
    builtIn(scene)
  ) : (
    <svg {...frame} dangerouslySetInnerHTML={{ __html: `${drawing!.shadow ?? ''}<g class="mascote-bob">${drawing!.body}</g>` }} />
  );

  const box: CSSProperties = { width: size, height: size };
  const attach = (node: HTMLElement | null) => {
    ref.current = node;
  };
  return onPress ? (
    <button ref={attach} type="button" className="mascote-figure mascote-button" style={box} aria-label={`${label}. ${pressLabel}`} onClick={onPress}>
      {picture}
    </button>
  ) : (
    <span ref={attach} role="img" aria-label={label} className="mascote-figure" style={box}>
      {picture}
    </span>
  );
});

export function Bubble({ text, closeLabel, onClose }: { text: string; closeLabel?: string; onClose?: () => void }) {
  return (
    <div className={onClose ? 'mascote-bubble mascote-closable' : 'mascote-bubble'}>
      <span className="mascote-text">{text}</span>
      {onClose && (
        <button type="button" className="mascote-close" aria-label={closeLabel} onClick={onClose}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M4 4L16 16M16 4L4 16" />
          </svg>
        </button>
      )}
    </div>
  );
}
