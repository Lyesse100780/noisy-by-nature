export type BusboardSlots = 14 | 20;
export type BusboardCounts = Record<BusboardSlots, number>;

export const BUSBOARD_OPTIONS = [
  { slots: 14, price: 40 },
  { slots: 20, price: 45 },
] as const;

export const busboardMinHp = (format: string, slots: BusboardSlots) =>
  format === "3U" ? (slots === 14 ? 84 : 104) : (slots === 14 ? 72 : 84);

export const busboardAvailable = (format: string, hp: number, slots: BusboardSlots) =>
  ["3U", "6U", "7U", "9U"].includes(format) && hp >= busboardMinHp(format, slots);

export const normalizeBusboards = (format: string, hp: number, counts: BusboardCounts): BusboardCounts => {
  const count = (slots: BusboardSlots, max: number) => busboardAvailable(format, hp, slots)
    ? Math.max(0, Math.min(max, Number.isFinite(counts[slots]) ? Math.floor(counts[slots]) : 0))
    : 0;
  const small = count(14, 4);
  return { 14: small, 20: count(20, 4 - small) };
};

export const busboardPrice = (counts: BusboardCounts) =>
  BUSBOARD_OPTIONS.reduce((total, option) => total + counts[option.slots] * option.price, 0);
