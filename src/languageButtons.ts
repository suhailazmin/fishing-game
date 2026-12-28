import { currentLanguage, say, setLanguage } from './language';
import { saveLanguage } from './storage';

/** Words in the page itself, with how to put them back in another language. */
function pageTexts(): (() => void)[] {
  const updates: (() => void)[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const english = node.data;
    const words = english.trim();
    if (words) updates.push(() => void (node.data = english.replace(words, () => say(words))));
  }
  for (const name of ['aria-label', 'placeholder']) {
    for (const element of document.querySelectorAll(`[${name}]`)) {
      const english = element.getAttribute(name) ?? '';
      updates.push(() => element.setAttribute(name, say(english)));
    }
  }
  return updates;
}

/**
 * Shows the page in the player's language, and makes the buttons that change it work.
 * Must run before anything else writes in the page. `onChange` runs after the player picks another language.
 */
export function setUpLanguage(onChange: () => void): void {
  const updates = pageTexts();
  const buttons = document.querySelectorAll<HTMLButtonElement>('.language');
  const show = () => {
    const isMalay = currentLanguage() === 'ms';
    document.documentElement.lang = currentLanguage();
    for (const update of updates) update();
    // The privacy page has both languages.
    document.querySelector('#privacy')?.setAttribute('href', isMalay ? 'privacy.html#ms' : 'privacy.html');
    for (const button of buttons) {
      // Named in its own language, so a player who cannot read this one still finds it.
      // The title screen's button also has a picture, which must stay.
      (button.querySelector('span') ?? button).textContent = isMalay ? 'English' : 'Bahasa Melayu';
      button.lang = isMalay ? 'en' : 'ms';
    }
  };
  for (const button of buttons) {
    // Presses on the title screen's button must not also cast the line or hide the title.
    for (const name of ['pointerdown', 'keydown', 'keyup'] as const) button.addEventListener(name, (event) => event.stopPropagation());
    button.addEventListener('click', () => {
      setLanguage(currentLanguage() === 'ms' ? 'en' : 'ms');
      saveLanguage(currentLanguage());
      show();
      onChange();
    });
  }
  show();
}
