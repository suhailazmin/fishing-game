import { CONFIG } from '../config';
import type { CollectionEntry, FishSpecies } from '../game/types';
import { heavyFrom, nextShell, shellsOf } from '../game/mastery';
import { favouriteBait } from '../game/progress';
import { say } from '../language';
import type { Brush } from './brush';
import { drawFish, fishReach } from './fishArt';
import { drawShells, drawStars, drawTrophy } from './hud';
import { computeStory, type Layout } from './layout';
import { COLORS, RARITY_COLORS, RARITY_NAMES } from './theme';
import { TIME_NAMES } from './weather';

/** How to win the next shell of a caught fish. */
function shellHint(species: FishSpecies, entry: CollectionEntry): string {
  switch (nextShell(species, entry)) {
    case 'regular':
      return say('Next shell: catch {count} more', { count: CONFIG.shells.catches[species.rarity] - entry.count });
    case 'heavy':
      return say('Next shell: catch one of {weight} kg', { weight: heavyFrom(species).toFixed(2) });
    case 'trophy':
      return 'Next shell: land a trophy';
    case 'clean':
      return 'Next shell: keep the line out of danger';
    default:
      return 'All shells won!';
  }
}

/** One fish, large, with its story. A fish not caught yet is a dark shape, and its story stays secret. */
export function drawStory(
  brush: Brush,
  species: FishSpecies,
  entry: CollectionEntry | undefined,
  isBiting: boolean,
  layout: Layout,
  time: number,
): void {
  const { card, picture, words } = computeStory(layout);
  const { unit } = layout;
  const color = RARITY_COLORS[species.rarity];
  const edge = 4 * unit;
  const frame = entry && entry.trophies > 0 ? COLORS.trophy : color;
  brush.rounded(card.x - edge, card.y - edge, card.width + edge * 2, card.height + edge * 2, 20 * unit, frame);
  brush.rounded(card.x, card.y, card.width, card.height, 16 * unit);

  brush.rounded(picture.x, picture.y, picture.width, picture.height, 10 * unit, entry ? COLORS.slotWater : COLORS.slotWaterEmpty);
  if (entry) {
    for (let i = 0; i < 7; i++) {
      const rise = (time * 0.18 + i * 0.29) % 1;
      const x = picture.x + picture.width * (0.08 + i * 0.14);
      brush.circle(x, picture.y + picture.height * (0.94 - rise * 0.88), (1.5 + (i % 3)) * unit, COLORS.foam);
    }
  }
  drawFish(brush, species.id, {
    x: picture.x + picture.width * 0.52,
    y: picture.y + picture.height / 2 + (entry ? Math.sin(time * 2) * 2 * unit : 0),
    length: Math.min(picture.width * 0.74, (picture.height * 0.46) / fishReach(species.id)),
    silhouette: entry ? undefined : COLORS.silhouette,
    swish: entry ? Math.sin(time * 4) : 0,
  });
  if (entry) {
    drawTrophy(brush, picture.x + picture.width - 20 * unit, picture.y + 20 * unit, 24 * unit, entry.trophies > 0);
    drawShells(brush, shellsOf(species, entry).length, picture.x + picture.width / 2, picture.y + picture.height - 16 * unit, 20 * unit);
  }

  // The words are designed for a box 236 high and shrink on small screens.
  const scale = Math.min(unit, words.height / 236);
  const x = words.x + words.width / 2;
  const line = (value: string, y: number, size: number, textColor = COLORS.text, weight = 600) =>
    brush.text(value, x, words.y + y * scale, size * scale, textColor, weight, words.width);
  line(species.name, 15, 25, COLORS.text, 800);
  drawStars(brush, species.rarity, x, words.y + 39 * scale, 6.5 * scale);
  line(say(RARITY_NAMES[species.rarity]).toUpperCase(), 58, 12, color, 800);
  line(entry ? say('Best {weight} kg   ·   Caught {count}', { weight: entry.heaviest.toFixed(2), count: entry.count }) : 'Not caught yet', 77, 14);
  const times = species.bites?.map((when) => say(TIME_NAMES[when])).join(', ') ?? say('Any time');
  line(say('Bites: {times}', { times }), 96, 13, isBiting ? COLORS.praise : COLORS.timeOff, 700);
  const bait = favouriteBait(species.id);
  if (bait) line(say('Likes: {bait}', { bait: say(bait.name) }), 114, 13, COLORS.text, 700);
  if (entry) line(shellHint(species, entry), 132, 13, COLORS.shellText, 700);

  const story = entry ? species.story : 'Catch this fish to read its story.';
  const size = 15.5 * scale;
  const lines = brush.wrap(story, words.width - 8 * unit, size);
  const lineHeight = 20 * scale;
  // In the middle of the space that is left.
  const first = words.y + (entry ? 188 : 173) * scale - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((text, i) => brush.text(text, x, first + i * lineHeight, size, COLORS.text));
}
