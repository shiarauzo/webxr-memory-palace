import type { ListId, Locus, ObjectItem } from "./types";

export const LIST_A: ObjectItem[] = [
  { id: "a01", listId: "A", name: "Apple", aliases: ["red apple"] },
  { id: "a02", listId: "A", name: "Lamp", aliases: ["table lamp", "desk lamp"] },
  { id: "a03", listId: "A", name: "Book", aliases: ["hardcover", "novel"] },
  { id: "a04", listId: "A", name: "Mug", aliases: ["cup", "coffee mug", "coffee cup"] },
  { id: "a05", listId: "A", name: "Clock", aliases: ["alarm clock", "desk clock"] },
  { id: "a06", listId: "A", name: "Houseplant", aliases: ["plant", "potted plant", "house plant"] },
  { id: "a07", listId: "A", name: "Key", aliases: ["keys", "door key"] },
  { id: "a08", listId: "A", name: "Shoe", aliases: ["sneaker", "boot"] },
  { id: "a09", listId: "A", name: "Umbrella", aliases: [] },
  { id: "a10", listId: "A", name: "Bottle", aliases: ["water bottle"] },
  { id: "a11", listId: "A", name: "Scissors", aliases: ["scissor"] },
  { id: "a12", listId: "A", name: "Headphones", aliases: ["headset", "earphones"] },
];

export const LIST_B: ObjectItem[] = [
  { id: "b01", listId: "B", name: "Banana", aliases: [] },
  { id: "b02", listId: "B", name: "Candle", aliases: [] },
  { id: "b03", listId: "B", name: "Pen", aliases: ["ballpoint", "ballpoint pen"] },
  { id: "b04", listId: "B", name: "Plate", aliases: ["dish"] },
  { id: "b05", listId: "B", name: "Camera", aliases: ["photo camera"] },
  { id: "b06", listId: "B", name: "Flower", aliases: ["bouquet", "rose"] },
  { id: "b07", listId: "B", name: "Padlock", aliases: ["lock"] },
  { id: "b08", listId: "B", name: "Hat", aliases: ["cap"] },
  { id: "b09", listId: "B", name: "Backpack", aliases: ["rucksack", "bag"] },
  { id: "b10", listId: "B", name: "Glass", aliases: ["drinking glass", "tumbler"] },
  { id: "b11", listId: "B", name: "Hammer", aliases: [] },
  { id: "b12", listId: "B", name: "Watch", aliases: ["wristwatch", "wrist watch"] },
];

export const LISTS: Record<ListId, ObjectItem[]> = { A: LIST_A, B: LIST_B };

/**
 * Twelve loci in a 3 × 3 m living room, visited in this fixed order.
 * Coordinates are metres. Floor is y = 0. Door wall is +Z, fireplace wall is −Z.
 */
export const LOCI: Locus[] = [
  {
    id: "door",
    index: 1,
    name: "Front door",
    description: "The entrance on the south wall",
    position: [-0.55, 1.05, 1.42],
    viewPosition: [0.15, 1.55, 0.55],
  },
  {
    id: "coatrack",
    index: 2,
    name: "Coat rack",
    description: "Standing rack to the right of the door",
    position: [0.75, 1.25, 1.28],
    viewPosition: [0.15, 1.55, 0.55],
  },
  {
    id: "window",
    index: 3,
    name: "Window",
    description: "West window looking onto the rain",
    position: [-1.35, 1.15, 0.45],
    viewPosition: [-0.4, 1.55, 0.45],
  },
  {
    id: "bookshelf",
    index: 4,
    name: "Bookshelf",
    description: "Tall shelf of coloured books on the west wall",
    position: [-1.28, 1.05, -0.75],
    viewPosition: [-0.35, 1.55, -0.55],
  },
  {
    id: "desk",
    index: 5,
    name: "Desk",
    description: "Writing desk in the north-west corner",
    position: [-0.75, 0.74, -1.15],
    viewPosition: [-0.15, 1.55, -0.35],
  },
  {
    id: "armchair",
    index: 6,
    name: "Red armchair",
    description: "The red armchair facing the fireplace",
    position: [0.85, 0.52, -0.5],
    viewPosition: [0.2, 1.55, -0.2],
  },
  {
    id: "aquarium",
    index: 7,
    name: "Aquarium",
    description: "Glass tank on a stand against the east wall",
    position: [1.28, 0.95, -0.15],
    viewPosition: [0.45, 1.55, -0.15],
  },
  {
    id: "plant",
    index: 8,
    name: "Large plant",
    description: "Tall potted plant in the south-east corner",
    position: [1.12, 0.7, 0.85],
    viewPosition: [0.35, 1.55, 0.45],
  },
  {
    id: "mantel",
    index: 9,
    name: "Fireplace",
    description: "Mantel above the fireplace on the north wall",
    position: [0.12, 1.22, -1.32],
    viewPosition: [0.12, 1.55, -0.4],
  },
  {
    id: "sofa",
    index: 10,
    name: "Sofa",
    description: "Sofa facing the fireplace",
    position: [0.05, 0.5, 0.62],
    viewPosition: [0.05, 1.55, 0.05],
  },
  {
    id: "coffeetable",
    index: 11,
    name: "Coffee table",
    description: "Low table in the centre of the room",
    position: [0.05, 0.42, 0.08],
    viewPosition: [0.05, 1.55, 0.85],
  },
  {
    id: "sidetable",
    index: 12,
    name: "Lamp table",
    description: "Side table with the lit lamp",
    position: [0.85, 0.54, -1.05],
    viewPosition: [0.25, 1.55, -0.55],
  },
];

export function objectsFor(listId: ListId): ObjectItem[] {
  return LISTS[listId];
}

export function objectById(id: string): ObjectItem | undefined {
  return LIST_A.find((o) => o.id === id) || LIST_B.find((o) => o.id === id);
}

export function pairing(listId: ListId): { locus: Locus; object: ObjectItem }[] {
  const objects = objectsFor(listId);
  return LOCI.map((locus, i) => ({
    locus,
    object: objects[i]!,
  }));
}

export function allObjectNames(): string[] {
  return [...LIST_A, ...LIST_B].map((o) => o.name);
}
