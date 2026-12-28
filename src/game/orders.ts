import { CONFIG } from '../config';
import type { Random } from './fish';
import type { CaughtFish, FishSpecies, Order, PlaceId, Progress } from './types';

export const orderedFish = ({ fish }: Order): FishSpecies | undefined => CONFIG.fish.find(({ id }) => id === fish);

/** What an order pays on top of the price of the fish. It grows with the best place the player has opened. */
export function orderReward(order: Order, { places }: Progress): number {
  const { rewards, heavyReward } = CONFIG.orders;
  const best = Math.max(1, ...CONFIG.places.filter(({ id }) => places.includes(id)).map(({ orderBonus }) => orderBonus));
  const reward = rewards[orderedFish(order)?.rarity ?? 'common'] ?? 0;
  return Math.round(reward * best * (order.minWeight > 0 ? heavyReward : 1));
}

/** Makes a set of orders, spread over the open places, each from another villager and for another fish. */
function newOrders(places: PlaceId[], random: Random): Order[] {
  const { count, rewards, heavyChance, heavyFrom } = CONFIG.orders;
  const pick = <Item>(items: Item[]): Item | undefined => items[Math.floor(random() * items.length)];
  const orders: Order[] = [];
  for (let i = 0; i < count; i++) {
    const inPlace = (place: PlaceId) => orders.filter((order) => orderedFish(order)?.place === place).length;
    const fewest = Math.min(...places.map(inPlace));
    const place = pick(places.filter((id) => inPlace(id) === fewest));
    const fish = pick(CONFIG.fish.filter((option) => option.place === place && rewards[option.rarity] && !orders.some((order) => order.fish === option.id)));
    const villager = pick(CONFIG.villagers.filter(({ id }) => !orders.some((order) => order.villager === id)));
    if (!fish || !villager) continue;
    // Whole kilograms, so small fish are never asked for by weight.
    const heavy = Math.floor(fish.weightMin + (fish.weightMax - fish.weightMin) * heavyFrom);
    orders.push({ villager: villager.id, fish: fish.id, minWeight: random() < heavyChance ? heavy : 0, isDone: false });
  }
  return orders;
}

/** Brings new orders on a new day, and once all of them are done. */
export function refreshOrders(progress: Progress, date: string, random: Random): void {
  const { orders, places } = progress;
  if (orders.date === date && orders.list.some(({ isDone }) => !isDone)) return;
  progress.orders = { date, seen: false, list: newOrders(places, random) };
}

/** Hands over a catch. Returns the order it finished, if any. */
export function fillOrder({ orders }: Progress, { species, weight }: CaughtFish): Order | undefined {
  const order = orders.list.find(({ fish, minWeight, isDone }) => !isDone && fish === species.id && weight >= minWeight);
  if (order) order.isDone = true;
  return order;
}
