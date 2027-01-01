import type { CustomCharacter } from './custom';
import type { Templates } from './templates/types';
import type { Figure } from './types';

// Every entry of the package is bundled on its own, so the lists live outside the modules.
function shared<T>(name: string): Map<string, T> {
  const key = Symbol.for(`mascote-kit.${name}`);
  const store = globalThis as unknown as Record<symbol, Map<string, T> | undefined>;
  return (store[key] ??= new Map<string, T>());
}

/** Registered characters that draw themselves. */
export const ownDrawings = shared<CustomCharacter>('characters');
/** Registered characters made of layers, like the built-in ones. */
export const ownFigures = shared<Figure>('figures');
/** Registered languages. */
export const ownTexts = shared<Templates>('locales');
