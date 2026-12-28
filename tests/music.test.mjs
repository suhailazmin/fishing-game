// Checks the music: tunes that fit their bars, one for each place, and when it plays, rests and gets softer.
import assert from 'node:assert/strict';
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
const { Game } = await vite.ssrLoadModule('/src/game/game.ts');
const { Music } = await vite.ssrLoadModule('/src/audio/music.ts');
const { TUNES } = await vite.ssrLoadModule('/src/audio/tunes.ts');
const { music: settings } = CONFIG.sound;

/** A synth that writes down each note, with a clock that the test moves. */
function listen() {
  const notes = [];
  const synth = {
    clock: 0,
    on: (channel) => ({ tone: (tone) => notes.push({ ...tone, channel, at: synth.clock + tone.delay }) }),
  };
  const music = new Music(synth, () => 0.5);
  const run = (seconds, place = 'lake', phase = 'idle') => {
    const from = notes.length;
    for (let i = 0; i < seconds * 60; i++) {
      synth.clock += 1 / 60;
      music.update(place, phase);
    }
    return notes.slice(from);
  };
  return { synth, music, notes, run };
}
const lengthOf = ({ bars, plucks, step }) => bars.length * plucks.length * step;
const isMelody = ({ shape, volume }) => !(shape === 'triangle' && volume === settings.volume * settings.pluckVolume);

test('every place has a tune whose bars add up, with notes that a phone can play', () => {
  assert.deepEqual(Object.keys(TUNES).sort(), CONFIG.places.map(({ id }) => id).sort());
  for (const [place, { bars, plucks }] of Object.entries(TUNES)) {
    bars.forEach(({ chord, melody }, i) => {
      assert.equal(melody.reduce((sum, [, steps]) => sum + steps, 0), plucks.length, `${place}, bar ${i + 1}`);
      for (const note of [...chord, ...melody.map(([pitch]) => pitch).filter(Boolean)]) assert.ok(note >= 48 && note <= 84, `${place}, bar ${i + 1}: ${note}`);
    });
  }
});

for (const [place, tune] of Object.entries(TUNES)) {
  test(`${place}: the tune plays in time, rests, and comes back without its melody`, () => {
    const { notes, run } = listen();
    run(settings.startAfter + lengthOf(tune) * 2 + 25, place);
    const end = settings.startAfter + lengthOf(tune);
    const first = notes.filter(({ at }) => at < end);
    assert.ok(first.some(isMelody));
    for (const { at, channel } of first) {
      assert.equal(channel, 'music');
      const steps = (at - first[0].at) / tune.step;
      assert.ok(Math.abs(steps - Math.round(steps)) < 0.001, `off the beat at ${at}`);
    }
    const second = notes.filter(({ at }) => at >= end);
    const rest = second[0].at - end;
    assert.ok(rest > settings.rest[0] - 0.1 && rest < settings.rest[1] + 0.1, `rested ${rest}`);
    assert.ok(!second.filter(({ at }) => at < second[0].at + lengthOf(tune)).some(isMelody));
  });
}

test('it is softer in a fight', () => {
  const loudest = (notes) => Math.max(...notes.map(({ volume }) => volume));
  const { run } = listen();
  const calm = loudest(run(8));
  assert.ok(Math.abs(loudest(run(5, 'lake', 'reeling').slice(3)) / calm - settings.quietInFight) < 0.001);
});

test('another place starts its own tune from the top', () => {
  const { run, synth } = listen();
  run(7);
  const from = synth.clock;
  const [first] = run(4, 'reef');
  assert.ok(first.at >= from + settings.startAfter);
  assert.ok(Math.abs(first.from - 440 * 2 ** ((TUNES.reef.bars[0].chord[0] - 69) / 12)) < 0.01);
});

test('nothing plays while muted, and nothing that was missed comes at once', () => {
  const { synth, music, notes, run } = listen();
  run(5);
  const before = notes.length;
  synth.clock = null;
  for (let i = 0; i < 100; i++) music.update('lake', 'idle');
  assert.equal(notes.length, before);
  synth.clock = 100;
  run(4);
  // One frame that took very long.
  synth.clock += 60;
  const late = notes.length;
  music.update('lake', 'idle');
  assert.ok(notes.length - late <= 6, `${notes.length - late} notes at once`);
});

test('moving the slider plays the tune at once, but does not disturb it', () => {
  const { synth, music, notes, run } = listen();
  run(settings.startAfter + lengthOf(TUNES.lake) + 1);
  const resting = notes.length;
  music.sample();
  run(0.1);
  assert.ok(notes.length > resting);
  run(3);
  const from = synth.clock;
  music.sample();
  const next = run(3);
  assert.ok(next.every(({ at }) => at >= from) && next[0].from !== notes[resting].from);
});
