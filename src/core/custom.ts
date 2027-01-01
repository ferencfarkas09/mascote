import { parseCharacter, toDrawing, toFigure } from './character';
import type { CharacterFile } from './character';
import { isCharacter } from './figures';
import { ownDrawings, ownFigures } from './registry';
import type { Look, Mood, OwnKind, Variant } from './types';

/** What a figure of your own is asked to draw. */
export interface DrawState {
  mood: Mood;
  variant: Variant;
  /** Draws the eyes closed. Only asked for in React Native; on the web CSS blinks. */
  blink: boolean;
  /** Where the eyes look, −1 to 1 on both axes. */
  look: Look;
  color?: string;
  accent?: string;
  /** Start every id inside the drawing with this, so two figures on one page do not clash. */
  idPrefix: string;
}

/** SVG elements in a 200 × 200 box, without the `<svg>` tag. */
export interface CustomDrawing {
  /** The figure. It breathes. Give each eye `class="mascote-eyes"` to make it blink on the web. */
  body: string;
  /** Stays still under the figure. */
  shadow?: string;
}

/** A character drawn by your own code. The markup is inserted as it is, so never build it from user input. */
export interface CustomCharacter {
  id: string;
  name: string;
  /** What the figure is, per language. Read out by screen readers. */
  kind: OwnKind;
  draw(state: DrawState): CustomDrawing;
}

/** A figure file as TypeScript sees an imported `.json`. It is checked when it is registered. */
export interface ImportedCharacter {
  name: string;
  layers?: object[];
  pictures?: object;
  face?: object;
  draw?: undefined;
}

/**
 * Makes a character of your own usable as `character="its-id"`, and returns that id.
 * Takes plain data, which is checked and cleaned first, or an object with a `draw` function.
 * Registering an id again replaces it.
 */
export function registerCharacter(character: CustomCharacter | CharacterFile | ImportedCharacter): string {
  const own = typeof character === 'object' && 'draw' in character && character.draw ? character : parseCharacter(character);
  const { id } = own;
  if (!id || id === 'random' || isCharacter(id)) {
    throw new Error(`mascote-kit: "${id}" cannot be used as the id of your own character`);
  }
  ownFigures.delete(id);
  ownDrawings.delete(id);
  if ('layers' in own) ownFigures.set(id, toFigure(own));
  else ownDrawings.set(id, 'pictures' in own ? toDrawing(own) : own);
  return id;
}

export const getCustomCharacter = (id: string | undefined): CustomCharacter | undefined => ownDrawings.get(id ?? '');
