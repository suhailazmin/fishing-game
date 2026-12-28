import { MALAY } from './malay';

export type Language = 'en' | 'ms';

let language: Language = 'en';

export const currentLanguage = (): Language => language;

export function setLanguage(next: Language): void {
  language = next;
}

/**
 * Gives a text in the player's language. The English text is the key, and one without a translation stays as it is.
 * Parts in curly brackets are filled in from `values`: say('Page {page}/{pages}', { page: 1, pages: 2 }).
 * Everything drawn with a Brush goes through here already, so only texts with values need this by hand.
 */
export function say(text: string, values: Record<string, string | number> = {}): string {
  const words = language === 'ms' ? (MALAY.get(text) ?? text) : text;
  return words.replace(/\{(\w+)\}/g, (part, name: string) => String(values[name] ?? part));
}
