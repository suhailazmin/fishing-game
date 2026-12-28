import type { FishLook } from './fishLook';
import { ICE_LOOKS } from './iceLooks';
import { LAKE_LOOKS } from './lakeLooks';
import { MANGROVE_LOOKS } from './mangroveLooks';
import { REEF_LOOKS } from './reefLooks';

/** The look of every fish, by id. Eels and rays are in `fishArt.ts`. */
export const LOOKS: Record<string, FishLook> = { ...LAKE_LOOKS, ...REEF_LOOKS, ...ICE_LOOKS, ...MANGROVE_LOOKS };
