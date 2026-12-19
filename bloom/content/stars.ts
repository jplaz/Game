/*
 * Lying back on her picnic blanket and looking up: by night, made-up constellations to find among
 * the stars (a few of them up each night); by day, clouds going over, some of them shaped like
 * something. All made up, only for the pleasure of looking: nothing to complete, nothing counted.
 */

/** A made-up constellation: its stars (x, y in the sky picture, around its middle; how bright, 1 to 3), and the lines that join them up. */
export type Constellation = {
  id: string;
  name: string;
  stars: readonly (readonly [number, number, 1 | 2 | 3])[];
  lines: readonly (readonly [number, number])[];
  /** What she sees in it, once it's traced. */
  words: string;
};

export const CONSTELLATIONS: readonly Constellation[] = [
  {
    id: "teapot",
    name: "The Teapot",
    stars: [
      [0, -30, 1],
      [-16, -20, 2],
      [16, -20, 2],
      [-20, 16, 2],
      [22, 16, 2],
      [26, -2, 1],
      [44, -18, 3],
      [-32, -14, 1],
      [-34, 6, 1],
    ],
    lines: [
      [1, 0],
      [0, 2],
      [1, 2],
      [2, 5],
      [5, 4],
      [4, 3],
      [3, 1],
      [5, 6],
      [1, 7],
      [7, 8],
      [8, 3],
    ],
    words: "Four stars for the pot, one for the lid, and the brightest one at the end of the spout. It's always pouring for someone.",
  },
  {
    id: "cat",
    name: "The Sleeping Cat",
    stars: [
      [14, -28, 1],
      [28, -26, 1],
      [24, -12, 3],
      [2, -20, 2],
      [-20, -14, 2],
      [-32, 4, 2],
      [-16, 18, 1],
      [6, 18, 1],
      [20, 8, 1],
    ],
    lines: [
      [2, 0],
      [0, 1],
      [1, 2],
      [0, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
    ],
    words: "Curled up nose to tail, the way a cat sleeps on the warm end of a bed.",
  },
  {
    id: "can",
    name: "The Watering Can",
    stars: [
      [-26, -8, 2],
      [8, -8, 2],
      [8, 20, 2],
      [-26, 20, 2],
      [26, -10, 1],
      [40, -24, 3],
      [-12, -28, 1],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [2, 4],
      [4, 5],
      [0, 6],
      [6, 1],
    ],
    words: "A can, a handle, a long spout, and a bright star just where the water sprinkles out.",
  },
  {
    id: "boat",
    name: "The Little Boat",
    stars: [
      [-34, 10, 2],
      [34, 10, 2],
      [22, 22, 1],
      [-22, 22, 1],
      [0, 10, 1],
      [0, -34, 3],
      [26, 2, 1],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 4],
    ],
    words: "A little boat with its sail up, going nowhere in particular.",
  },
  {
    id: "kite",
    name: "The Kite",
    stars: [
      [-6, -34, 2],
      [16, -14, 2],
      [2, 10, 3],
      [-24, -16, 2],
      [14, 20, 1],
      [6, 28, 1],
      [20, 36, 1],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [3, 1],
      [2, 4],
      [4, 5],
      [5, 6],
    ],
    words: "A kite on a long tail, flying high over the garden.",
  },
  {
    id: "snail",
    name: "The Snail",
    stars: [
      [-6, -6, 1],
      [2, -14, 1],
      [-6, -24, 2],
      [-22, -14, 2],
      [-20, 6, 2],
      [-32, 14, 1],
      [24, 14, 2],
      [32, 2, 3],
      [38, -12, 1],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
    ],
    words: "A snail, crossing the sky very slowly. It'll get there.",
  },
  {
    id: "lantern",
    name: "The Lantern",
    stars: [
      [0, -34, 1],
      [-14, -20, 2],
      [14, -20, 2],
      [-14, 16, 2],
      [14, 16, 2],
      [0, -2, 3],
    ],
    lines: [
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
    ],
    words: "A lantern, with the brightest star of all just where the candle would be.",
  },
  {
    id: "heron",
    name: "The Heron",
    stars: [
      [34, -30, 1],
      [20, -28, 3],
      [10, -12, 1],
      [-8, -2, 2],
      [-28, 4, 1],
      [4, 8, 1],
      [2, 22, 1],
      [4, 34, 2],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 2],
      [5, 6],
      [6, 7],
    ],
    words: "A heron, standing on one leg in a river of stars, waiting for a fish.",
  },
  {
    id: "acorn",
    name: "The Acorn",
    stars: [
      [2, -32, 1],
      [-20, -16, 2],
      [22, -16, 2],
      [0, -24, 1],
      [-16, 6, 2],
      [18, 6, 2],
      [2, 26, 3],
    ],
    lines: [
      [0, 3],
      [3, 1],
      [3, 2],
      [1, 2],
      [1, 4],
      [4, 6],
      [6, 5],
      [5, 2],
    ],
    words: "An acorn, with its little cap on. Every big oak started out like this.",
  },
  {
    id: "hedgehog",
    name: "The Hedgehog",
    stars: [
      [34, 10, 3],
      [22, -4, 1],
      [8, -18, 2],
      [-10, -22, 2],
      [-26, -10, 1],
      [-32, 8, 1],
      [-16, 18, 1],
      [14, 18, 1],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 0],
    ],
    words: "A hedgehog, trundling across the sky to wherever hedgehogs go.",
  },
  {
    id: "bee",
    name: "The Bee",
    stars: [
      [24, 2, 2],
      [4, 4, 3],
      [-18, 6, 2],
      [-30, 8, 1],
      [-8, -24, 1],
      [14, -22, 1],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 1],
      [1, 5],
      [5, 0],
    ],
    words: "A bee, on its way home to the hive with its legs full of pollen.",
  },
  {
    id: "swing",
    name: "The Swing",
    stars: [
      [-34, -30, 1],
      [-14, -30, 2],
      [14, -30, 2],
      [34, -28, 1],
      [-12, 16, 2],
      [16, 16, 3],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [2, 5],
      [4, 5],
    ],
    words: "A swing hung from a branch, still going gently to and fro.",
  },
];

export function constellationById(id: string): Constellation | undefined {
  return CONSTELLATIONS.find((c) => c.id === id);
}

/** A soft round puff of cloud: its middle, its size across and up and down, and its tilt. */
export type Puff = readonly [x: number, y: number, rx: number, ry: number, tilt?: number];

/** A cloud, shaped like something (or nothing much), and what she makes of it. */
export type CloudShape = { id: string; puffs: readonly Puff[]; words: string };

/** A sheep's woolly back: puffs all round an oval. */
const woolly: Puff[] = [[0, 2, 26, 13], ...Array.from({ length: 10 }, (_, i): Puff => [Math.cos((i / 10) * Math.PI * 2) * 26, Math.sin((i / 10) * Math.PI * 2) * 12 + 2, 10, 9])];

export const CLOUD_SHAPES: readonly CloudShape[] = [
  {
    id: "rabbit",
    puffs: [
      [-8, 10, 24, 20],
      [-20, 18, 14, 12],
      [20, -6, 13, 12],
      [14, -30, 5, 14, -0.2],
      [25, -29, 5, 13, 0.25],
      [-34, 10, 7, 7],
      [10, 28, 10, 5],
      [28, 0, 7, 6],
    ],
    words: "That one's a rabbit, sitting up, ears and all.",
  },
  {
    id: "sheep",
    puffs: [...woolly, [36, -4, 9, 11, 0.3], [-16, 22, 3.5, 8], [-6, 23, 3.5, 8], [10, 23, 3.5, 8], [20, 22, 3.5, 8]],
    words: "A sheep, with its little legs dangling.",
  },
  {
    id: "teapot",
    puffs: [
      [0, 6, 26, 18],
      [0, -13, 14, 5],
      [0, -20, 4.5, 4],
      [26, 0, 6, 5, -0.6],
      [33, -7, 5, 4, -0.7],
      [39, -14, 4, 3.5, -0.8],
      [-29, -4, 5, 5],
      [-35, 4, 5, 5],
      [-30, 12, 5, 5],
      [0, 22, 18, 4],
    ],
    words: "A teapot, spout and all. Time for a cup, then.",
  },
  {
    id: "whale",
    puffs: [
      [-4, 4, 40, 15],
      [-30, 2, 14, 13],
      [36, -2, 8, 6, -0.3],
      [46, -10, 10, 4, -0.7],
      [48, 4, 10, 4, 0.5],
      [-6, 14, 30, 6],
      [-30, -20, 3, 5],
      [-35, -27, 3.5, 3.5],
      [-25, -27, 3.5, 3.5],
    ],
    words: "A whale, swimming by with a puff of spray.",
  },
  {
    id: "snail",
    puffs: [
      [-6, -4, 19, 18],
      [-8, -16, 12, 9],
      [6, 14, 34, 6],
      [34, 6, 7, 9, 0.2],
      [36, -10, 2, 7, 0.2],
      [42, -8, 2, 7, 0.5],
      [37, -17, 3, 3],
      [45, -14, 3, 3],
    ],
    words: "A snail, crossing the sky as slowly as it likes.",
  },
  {
    id: "sailboat",
    puffs: [
      [0, 22, 36, 7],
      [0, 27, 26, 5],
      [4, 8, 15, 10],
      [4, -6, 11, 9],
      [4, -18, 7, 7],
      [4, -27, 4, 4],
      [-18, 10, 9, 8],
      [-14, -2, 6, 6],
    ],
    words: "A little sailboat, going wherever the wind takes it.",
  },
  {
    id: "cat",
    puffs: [
      [-4, 6, 28, 20],
      [20, -10, 13, 12],
      // (Pointed ears, and a tail curling up behind.)
      [13, -21, 4.6, 6, -0.3],
      [11.5, -27, 2.6, 4, -0.35],
      [28, -21, 4.6, 6, 0.3],
      [29.5, -27, 2.6, 4, 0.35],
      [-30, 18, 8, 5, 0.5],
      [-38, 10, 5, 5],
      [-4, 27, 12, 5],
      [14, 24, 8, 5, -0.3],
    ],
    words: "A cat, sunning itself with its ears up.",
  },
  {
    id: "duck",
    puffs: [
      [-2, 8, 30, 14],
      [-30, 0, 8, 6, -0.5],
      [22, -14, 11, 10],
      [16, -2, 8, 9],
      [35, -12, 8, 3.5, 0.1],
    ],
    words: "A duck, paddling along with nowhere to be.",
  },
  {
    id: "heart",
    puffs: [
      [-13, -6, 15, 14],
      [13, -6, 15, 14],
      [0, 8, 18, 12],
      [0, 18, 10, 8],
      [0, 25, 4, 4],
    ],
    words: "That one's a heart, as plain as anything.",
  },
];

/** Clouds that don't look like anything much (and what she thinks of them all the same). */
export const PLAIN_CLOUDS: readonly CloudShape[] = [
  {
    id: "puffy",
    puffs: [
      [-24, 4, 16, 12],
      [-4, -6, 20, 16],
      [18, 2, 17, 13],
      [32, 8, 10, 8],
      [0, 10, 30, 9],
    ],
    words: "Just a cloud, taking its time.",
  },
  {
    id: "long",
    puffs: [
      [-34, 6, 14, 8],
      [-14, 0, 16, 11],
      [8, -2, 18, 12],
      [30, 4, 15, 9],
      [0, 8, 40, 7],
    ],
    words: "A long, lazy cloud. It doesn't look like anything much, and it doesn't need to.",
  },
  {
    id: "tall",
    puffs: [
      [-14, 8, 16, 12],
      [6, 4, 18, 14],
      [0, -12, 14, 13],
      [-6, -26, 9, 9],
      [0, 12, 26, 8],
    ],
    words: "A big soft heap of a cloud, drifting over.",
  },
];
