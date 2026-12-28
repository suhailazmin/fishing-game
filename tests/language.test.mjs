// Checks that every text a player can see is also there in Bahasa Melayu.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
after(() => vite.close());
const { CONFIG } = await vite.ssrLoadModule('/src/config.ts');
const { MALAY } = await vite.ssrLoadModule('/src/malay.ts');
const { say, setLanguage } = await vite.ssrLoadModule('/src/language.ts');
const { loadLanguage, saveLanguage } = await vite.ssrLoadModule('/src/storage.ts');

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const missing = (texts) => [...new Set(texts)].filter((text) => text && !MALAY.has(text));

test('everything in the config has a translation', () => {
  const { rods, reels, lines, hats, bobbers, decor, tanks, tankDecor, baits, goals, records, challenges, weeklyChallenges, moveTips, fish, trips } = CONFIG;
  const texts = [
    ...[rods, reels, lines, hats, bobbers, decor, tanks, tankDecor, baits, records].flat().map(({ name }) => name),
    ...[...reels, ...lines].flatMap(({ good, bad }) => [good, bad]),
    ...[baits, goals, challenges, weeklyChallenges, moveTips].flat().map(({ text }) => text),
    ...fish.map(({ story }) => story),
    ...trips.boosts.flatMap(({ name, good, bad }) => [name, good, bad]),
  ];
  assert.deepEqual(missing(texts), []);
});

test('the texts in the code have a translation', () => {
  const files = [
    ...readdirSync(new URL('../src/render', import.meta.url)).map((name) => `src/render/${name}`),
    'src/main.ts', 'src/share.ts', 'src/saveScreen.ts', 'src/account/accountScreen.ts', 'src/game/game.ts',
  ];
  const texts = files.flatMap((file) => {
    const code = read(file).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '').replace(/^.*(?:new Error\(|console\.|^import |FONT =|code: ).*$/gm, '');
    const quoted = [...code.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)].map((match) => match[1] ?? match[2]);
    const said = [...code.matchAll(/\bsay\(\s*'([^'\n]*)'/g)].map((match) => match[1]);
    // Texts start with a capital letter. Other words in quotes are names inside the code.
    return [...quoted.filter((text) => /^(← )?[A-Z][A-Za-z']/.test(text) && !/^(Key[A-Z]|Escape|Tab|AbortError)$/.test(text)), ...said];
  });
  assert.ok(texts.length > 100, 'the texts were not found');
  assert.deepEqual(missing(texts), []);
});

test('the texts in the page have a translation', () => {
  const body = read('index.html').replace(/^[\s\S]*<body>|<!--[\s\S]*?-->/g, '');
  const texts = [
    ...[...body.matchAll(/>([^<>]+)</g)].map((match) => match[1].trim()),
    ...[...body.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)].map((match) => match[1]),
  ].filter((text) => /[A-Za-z]/.test(text));
  assert.deepEqual(missing(texts), []);
});

test('translations keep the parts that are filled in', () => {
  const parts = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [english, malay] of MALAY) assert.deepEqual(parts(malay), parts(english), english);
});

test('translating twice changes nothing', () => {
  // A text made with say() is looked up again when it is drawn.
  setLanguage('ms');
  for (const malay of MALAY.values()) assert.equal(say(malay), malay);
  setLanguage('en');
});

test('values are filled in, in both languages', () => {
  assert.equal(say('{count} left', { count: 3 }), '3 left');
  setLanguage('ms');
  assert.equal(say('{count} left', { count: 3 }), 'Tinggal 3');
  assert.equal(say('Seluang'), 'Seluang');
  setLanguage('en');
});

test('the game starts in the language of the device, until the player picks one', (t) => {
  const stored = new Map();
  const define = (name, value) => Object.defineProperty(globalThis, name, { configurable: true, value });
  define('localStorage', { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => void stored.set(key, value) });
  for (const [device, language] of [['ms-MY', 'ms'], ['ms', 'ms'], ['en-GB', 'en'], ['zh-CN', 'en']]) {
    define('navigator', { language: device });
    assert.equal(loadLanguage(), language, device);
  }
  define('navigator', { language: 'ms-MY' });
  saveLanguage('en');
  assert.equal(loadLanguage(), 'en');
});
