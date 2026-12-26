type Rgb = [number, number, number];

const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

/** Returns `#rrggbb` for a 3 or 6 digit hex colour, or undefined for anything else. */
export function parseHex(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const hex = value.trim();
  if (!HEX.test(hex)) return undefined;
  return (hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex).toLowerCase();
}

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (rgb: readonly number[]) =>
  `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;

/** Mixes `weight` (0–1) of `other` into `hex`. */
export function mix(hex: string, other: string, weight: number): string {
  const b = toRgb(other);
  return toHex(toRgb(hex).map((v, i) => v * (1 - weight) + b[i]! * weight));
}

/** Perceived brightness, 0 (black) to 1 (white). */
export function brightness(hex: string): number {
  const [r, g, b] = toRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Darkens a colour the way light falls off a real object: warm colours turn
 * towards red instead of going muddy, cool ones towards violet.
 */
export function shade(hex: string, weight: number): string {
  const [r, g, b] = toRgb(hex);
  const cool = mix(hex, '#2a1248', weight * (1 - 0.35 * brightness(hex)));
  const warm = mix(hex, toHex([r * 0.72, g * 0.42, b * 0.42]), Math.min(1, weight * 1.7));
  const warmth = r >= g ? Math.max(0, Math.min(1, (r - b) / 170)) : 0;
  return mix(cool, warm, warmth);
}
