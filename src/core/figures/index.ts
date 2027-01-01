import type { Figure, Kind } from '../types';
import { ownFigures } from '../registry';
import { ANIMALS } from './animals';
import { CREW } from './crew';
import { PLANTS } from './plants';
import { PLAY } from './play';
import { ROBOTS } from './robots';
import { SEA } from './sea';
import { SEASONS } from './seasons';
import { SNACKS } from './snacks';
import { TALES } from './tales';
import { THINGS } from './things';
import { WHEELS } from './wheels';

const GROUPS = {
  animals: ANIMALS, sea: SEA, plants: PLANTS, snacks: SNACKS, crew: CREW, tales: TALES, robots: ROBOTS, things: THINGS, play: PLAY, wheels: WHEELS, seasons: SEASONS,
};

export type CharacterGroup = keyof typeof GROUPS;
export type CharacterId = (typeof GROUPS)[CharacterGroup][number]['id'];

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  group: CharacterGroup;
  /** What the figure is, per language. */
  kind: Kind;
  /** The figure's own body colour. */
  color: string;
  /** The figure's own accent colour. */
  accent: string;
}

const figures = new Map<string, Figure>();
const list: CharacterInfo[] = [];

for (const group of Object.keys(GROUPS) as CharacterGroup[]) {
  for (const figure of GROUPS[group]) {
    figures.set(figure.id, figure);
    const { id, name, kind, color, accent } = figure;
    list.push({ id, name, group, kind, color, accent });
  }
}

/** Every character with its name, group and own colours. */
export const characters: readonly CharacterInfo[] = list;

export const characterGroups = Object.keys(GROUPS) as readonly CharacterGroup[];

export const DEFAULT_CHARACTER: CharacterId = 'miu';

export const isCharacter = (id: unknown): id is CharacterId => typeof id === 'string' && figures.has(id);

/** Picks a character at random, optionally from one group. */
export function randomCharacter(group?: CharacterGroup): CharacterId {
  const pool = group ? list.filter((item) => item.group === group) : list;
  return pool[Math.floor(Math.random() * pool.length)]!.id;
}

export const getFigure = (id: string | undefined): Figure => figures.get(id ?? '') ?? ownFigures.get(id ?? '') ?? figures.get(DEFAULT_CHARACTER)!;
