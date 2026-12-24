import { CONFIG } from '../config';
import type { FishSpecies, JournalPage } from './types';

export const fishOf = (page: JournalPage): FishSpecies[] => CONFIG.fish.filter(({ place }) => place === page);

/** How many sheets a page of the journal needs. The records fit on one. */
export const sheetCount = (page: JournalPage): number => Math.max(1, Math.ceil(fishOf(page).length / CONFIG.journalSheet));

export const fishOnSheet = (page: JournalPage, sheet: number): FishSpecies[] =>
  fishOf(page).slice(sheet * CONFIG.journalSheet, (sheet + 1) * CONFIG.journalSheet);
