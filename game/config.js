// Starlight Salvage — tuning numbers and palette. One job: every number the
// rest of the game reads, in one place, so a balance change is one edit here.
export const FIELD = { width: 960, height: 640 };

export const SHIP = {
  radius: 16,
  speed: 360, // pixels per second, keyboard or mouse
  fireCooldown: 0.17, // seconds between shots
  invulnSeconds: 2, // blinking safe time after a hit
};

export const BULLET = { speed: 640, radius: 4, length: 16 };

export const METEOR = {
  small: { radius: 13, score: 10, speedMin: 90, speedMax: 150 },
  medium: { radius: 22, score: 20, speedMin: 60, speedMax: 110 },
  large: { radius: 34, score: 30, speedMin: 40, speedMax: 75 },
};

export const CORE = { radius: 10, score: 50, fallSpeed: 95, dropChance: 0.28 };

export const START_LIVES = 3;
export const MAX_LIVES = 5;

/** Wave n (1-based): how fast meteors arrive, how fast they fall, how many kills end it. */
export function waveSpec(wave) {
  return {
    spawnInterval: Math.max(0.35, 1.05 - wave * 0.09),
    speedBonus: (wave - 1) * 14,
    killsToClear: 6 + wave * 4,
    largeChance: Math.min(0.35, 0.1 + wave * 0.03),
  };
}

/** A meteor destroyed low on the screen, close to the ship, pays this bonus on top. */
export const DANGER_LINE = 0.55; // fraction of FIELD.height
export const DANGER_BONUS = 0.5; // +50% of the meteor's score

export const COLORS = {
  space: '#070b1e',
  spaceDeep: '#0d1330',
  star: '#dfe8ff',
  ship: '#ffd166',
  shipTrim: '#ff7b54',
  bullet: '#ffe66d',
  meteor: '#b08968',
  meteorDark: '#7f5539',
  core: '#7ef9d2',
  coreGlow: '#2de1a7',
  hud: '#f4f7ff',
  danger: '#ff5d73',
  banner: '#8ecbff',
};
