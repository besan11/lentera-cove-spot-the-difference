// Level definitions and the fifteen planted differences of Lentera Cove.
// Coordinates live in the shared 600x560 scene space both panels draw in,
// so a click on either picture can be tested against the same list.

export const SCENE_W = 600;
export const SCENE_H = 560;

export const DIFFICULTIES = {
  casual:  { label: 'Casual',  count: 8,  seconds: 0,   wrongPenalty: 0, hints: 5, radiusScale: 1.25 },
  classic: { label: 'Classic', count: 12, seconds: 180, wrongPenalty: 5, hints: 3, radiusScale: 1.0 },
  expert:  { label: 'Expert',  count: 15, seconds: 150, wrongPenalty: 8, hints: 2, radiusScale: 0.82 },
};

// Every difference the painter knows how to lie about. The right panel is
// drawn with the active set applied; the left panel is always the truth.
export const DIFFERENCES = [
  { id: 'flag',    x: 170, y: 50,  r: 30, label: 'Tower flag changed colour' },
  { id: 'clock',   x: 150, y: 138, r: 34, label: 'Clock tells a different time' },
  { id: 'lamp',    x: 516, y: 118, r: 32, label: 'Lighthouse lamp turned green' },
  { id: 'window',  x: 240, y: 332, r: 30, label: 'A window went dark' },
  { id: 'awning',  x: 105, y: 412, r: 42, label: 'Stall awning lost its stripes' },
  { id: 'cat',     x: 318, y: 478, r: 34, label: 'The pier cat vanished' },
  { id: 'sail',    x: 118, y: 486, r: 40, label: 'Sail stripe changed colour' },
  { id: 'lantern', x: 325, y: 252, r: 30, label: 'One lantern is missing' },
  { id: 'sign',    x: 346, y: 352, r: 40, label: 'Fish sign is misspelled' },
  { id: 'smoke',   x: 452, y: 252, r: 36, label: 'Chimney smoke changed shape' },
  { id: 'umbrella',x: 528, y: 404, r: 40, label: 'Beach umbrella swapped colours' },
  { id: 'bird',    x: 340, y: 72,  r: 34, label: 'An extra bird joined the flock' },
  { id: 'buoy',    x: 238, y: 524, r: 30, label: 'Harbour buoy repainted' },
  { id: 'barrels', x: 452, y: 490, r: 38, label: 'A barrel rolled away' },
  { id: 'curtain', x: 82,  y: 338, r: 30, label: 'Curtains changed colour' },
];

export const LEVELS = [
  {
    name: 'Harbor Dusk',
    blurb: 'The fishing boats come home and somebody has been meddling.',
    sky: ['#2e1a5e', '#7a3b7d', '#e86a5e', '#ffb36b'],
    sun: { x: 428, y: 196, r: 34, color: '#ffd98a', moon: false },
    hills: '#4a2a6e', hillsFar: '#5e3a7d',
    water: ['#274b7a', '#17335c'], sparkle: '#ffd98a',
    night: 0.35, stars: 40, glow: 0.7,
  },
  {
    name: 'Market Noon',
    blurb: 'Bunting, spice sacks and a liar loose among the stalls.',
    sky: ['#3d9be9', '#7cc7f2', '#bfe9fb', '#e8fbff'],
    sun: { x: 96, y: 82, r: 30, color: '#fff3b0', moon: false },
    hills: '#5e9e6e', hillsFar: '#84bd8a',
    water: ['#2e8fb8', '#1c6a94'], sparkle: '#ffffff',
    night: 0, stars: 0, glow: 0.15,
  },
  {
    name: 'Lantern Night',
    blurb: 'Every lantern lit, every shadow suspicious.',
    sky: ['#070d2e', '#14205c', '#2a2a6e', '#4a3a7d'],
    sun: { x: 428, y: 96, r: 27, color: '#f4f0d8', moon: true },
    hills: '#1c2447', hillsFar: '#28335e',
    water: ['#14264d', '#0b1836'], sparkle: '#ffe9a8',
    night: 1, stars: 130, glow: 1,
  },
];

// Rotate the difference list per level so each cove hides a fresh set,
// then take as many as the difficulty asks for.
export function differencesFor(levelIndex, difficultyKey) {
  const count = DIFFICULTIES[difficultyKey].count;
  const offset = (levelIndex * 5) % DIFFERENCES.length;
  const rotated = DIFFERENCES.slice(offset).concat(DIFFERENCES.slice(0, offset));
  return rotated.slice(0, count);
}
