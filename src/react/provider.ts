import { createDefaults } from '../shared/defaults';
import type { MascoteProps } from './types';

const defaults = createDefaults<MascoteProps>();

/** Shared settings for every `<Mascote>` below it. */
export const MascoteProvider = defaults.MascoteProvider;
export const useDefaults = defaults.useDefaults;
