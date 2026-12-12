import { BiomeId, BiomePalette, MetaProgress, UpgradeDef, UpgradeId, WeaponDef } from './types';

export const TILE_SIZE = 32;

export const WEAPONS: WeaponDef[] = [
  {
    id: 'rusty_revolver',
    name: 'Iron Sidearm',
    rarity: 'common',
    kind: 'bullet',
    damage: 7,
    energyCost: 0,
    critChance: 10,
    spread: 4,
    fireRate: 3.6,
    projectileSpeed: 460,
    projectiles: 1,
    color: '#ffd670',
    accentColor: '#ffffff',
    unlockCost: 0,
    description: 'Dependable dungeon revolver. Zero energy cost and steady precision.',
  },
  {
    id: 'butchers_knife',
    name: "Butcher's Knife",
    rarity: 'common',
    kind: 'melee',
    damage: 14,
    energyCost: 0,
    critChance: 22,
    spread: 0,
    fireRate: 3.2,
    projectileSpeed: 0,
    projectiles: 1,
    meleeRange: 54,
    color: '#e5e7eb',
    accentColor: '#f87171',
    unlockCost: 0,
    description: 'Heavy cleaver that slices foes up close and destroys incoming enemy bullets.',
  },
  {
    id: 'scattergun',
    name: 'Crypt Scattergun',
    rarity: 'rare',
    kind: 'spread',
    damage: 5,
    energyCost: 2,
    critChance: 12,
    spread: 26,
    fireRate: 1.5,
    projectileSpeed: 420,
    projectiles: 5,
    color: '#fb923c',
    accentColor: '#fef08a',
    unlockCost: 60,
    description: 'Fires a 5-pellet buckshot blast that clears tightly packed rooms.',
  },
  {
    id: 'pulse_smg',
    name: 'Brass Pulse SMG',
    rarity: 'rare',
    kind: 'bullet',
    damage: 5,
    energyCost: 1,
    critChance: 8,
    spread: 11,
    fireRate: 9.5,
    projectileSpeed: 480,
    projectiles: 1,
    color: '#facc15',
    accentColor: '#fef9c3',
    unlockCost: 85,
    description: 'Rapid-fire clockwork submachine gun built for relentless suppression.',
  },
  {
    id: 'venom_crossbow',
    name: 'Venom Crossbow',
    rarity: 'rare',
    kind: 'poison',
    damage: 13,
    energyCost: 2,
    critChance: 25,
    spread: 2,
    fireRate: 2.3,
    projectileSpeed: 540,
    projectiles: 1,
    pierce: 1,
    color: '#4ade80',
    accentColor: '#bbf7d0',
    unlockCost: 110,
    description: 'High-crit toxic bolts that pierce and inflict corrosive poison damage.',
  },
  {
    id: 'frost_lance',
    name: 'Frost Lance',
    rarity: 'epic',
    kind: 'cryo',
    damage: 16,
    energyCost: 3,
    critChance: 20,
    spread: 2,
    fireRate: 2.0,
    projectileSpeed: 560,
    projectiles: 1,
    pierce: 2,
    color: '#38bdf8',
    accentColor: '#e0f2fe',
    unlockCost: 150,
    bossUnlock: 'Iron Warden',
    description: 'Piercing glacial spear-rifle that chills and slows enemies on impact.',
  },
  {
    id: 'twin_plasma',
    name: 'Twin Plasma Pistols',
    rarity: 'epic',
    kind: 'bullet',
    damage: 9,
    energyCost: 2,
    critChance: 24,
    spread: 6,
    fireRate: 5.5,
    projectileSpeed: 540,
    projectiles: 2,
    color: '#22d3ee',
    accentColor: '#ecfeff',
    unlockCost: 190,
    description: 'Fires synchronized twin plasma bolts with lethal critical strikes.',
  },
  {
    id: 'arc_railgun',
    name: 'Arc Railgun',
    rarity: 'epic',
    kind: 'laser',
    damage: 28,
    energyCost: 4,
    critChance: 30,
    spread: 0,
    fireRate: 1.25,
    projectileSpeed: 0,
    projectiles: 1,
    pierce: 99,
    color: '#60a5fa',
    accentColor: '#ffffff',
    unlockCost: 240,
    bossUnlock: 'Cryo Archlich',
    description: 'Instant hitscan lightning beam that pierces every enemy in its line.',
  },
  {
    id: 'hellfire_launcher',
    name: 'Hellfire Launcher',
    rarity: 'legendary',
    kind: 'rocket',
    damage: 34,
    energyCost: 5,
    critChance: 15,
    spread: 3,
    fireRate: 1.05,
    projectileSpeed: 370,
    projectiles: 1,
    blastRadius: 72,
    color: '#f97316',
    accentColor: '#fef08a',
    unlockCost: 300,
    description: 'Heavy dungeon cannon firing explosive shells with massive AoE blast.',
  },
  {
    id: 'sunbreaker_staff',
    name: 'Sunbreaker Staff',
    rarity: 'legendary',
    kind: 'homing',
    damage: 14,
    energyCost: 4,
    critChance: 28,
    spread: 24,
    fireRate: 2.2,
    projectileSpeed: 340,
    projectiles: 3,
    color: '#fbbf24',
    accentColor: '#fffbeb',
    unlockCost: 380,
    bossUnlock: 'Crimson Overlord',
    description: 'Launches three seeking solar orbs that curve relentlessly onto targets.',
  },
];

export const WEAPON_MAP: Record<string, WeaponDef> = Object.fromEntries(
  WEAPONS.map((w) => [w.id, w])
);

export const RARITY_COLORS: Record<string, string> = {
  common: '#e2e8f0',
  rare: '#4ade80',
  epic: '#c084fc',
  legendary: '#fbbf24',
};

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'vitality',
    name: 'Vitality Plating',
    description: 'Reinforce your knight core with additional maximum Health.',
    maxRank: 5,
    baseCost: 40,
    costStep: 35,
    effectPerRank: '+1 Max HP',
  },
  {
    id: 'aegis',
    name: 'Aegis Shield',
    description: 'Increase regenerating Shield capacity and shorten recharge delay.',
    maxRank: 5,
    baseCost: 45,
    costStep: 40,
    effectPerRank: '+1 Max Shield & faster regen',
  },
  {
    id: 'arcane',
    name: 'Arcane Capacitor',
    description: 'Expand maximum Energy pool and boost energy shard recovery.',
    maxRank: 5,
    baseCost: 35,
    costStep: 30,
    effectPerRank: '+35 Max Energy',
  },
  {
    id: 'quickstep',
    name: 'Shadow Greaves',
    description: 'Move faster through rooms and reduce Dodge Dash cooldown.',
    maxRank: 5,
    baseCost: 50,
    costStep: 40,
    effectPerRank: '+6% Move Speed & -10% Dash CD',
  },
  {
    id: 'sharpshooter',
    name: 'Runed Trigger',
    description: 'Enhance weapon impact damage and critical strike probability.',
    maxRank: 5,
    baseCost: 55,
    costStep: 45,
    effectPerRank: '+10% Damage & +5% Crit',
  },
  {
    id: 'scavenger',
    name: 'Soul Magnet',
    description: 'Increase Gold Coins and permanent Soul Gems dropped by foes.',
    maxRank: 5,
    baseCost: 40,
    costStep: 35,
    effectPerRank: '+20% Coin & Gem Drops',
  },
];

export const BIOMES: Record<BiomeId, BiomePalette> = {
  catacombs: {
    id: 'catacombs',
    name: 'Stone Catacombs',
    floorA: '#3d3f45',
    floorB: '#36383e',
    floorCrack: '#2b2d33',
    wallTop: '#565963',
    wallFace: '#2e3038',
    wallBorder: '#1a1b20',
    torchGlow: 'rgba(255, 168, 66, 0.22)',
    accent: '#f59e0b',
  },
  frost: {
    id: 'frost',
    name: 'Frost Crypt',
    floorA: '#303f52',
    floorB: '#2a3748',
    floorCrack: '#1e2938',
    wallTop: '#56728f',
    wallFace: '#263547',
    wallBorder: '#141e2b',
    torchGlow: 'rgba(72, 206, 255, 0.22)',
    accent: '#38bdf8',
  },
  citadel: {
    id: 'citadel',
    name: 'Obsidian Citadel',
    floorA: '#382a2e',
    floorB: '#302327',
    floorCrack: '#24181c',
    wallTop: '#5d4349',
    wallFace: '#2d1e22',
    wallBorder: '#180f12',
    torchGlow: 'rgba(255, 88, 66, 0.24)',
    accent: '#f43f5e',
  },
};

export interface StageConfig {
  floorIndex: number; // 0..8 (1-1 to 3-3)
  label: string;
  biome: BiomeId;
  isBossStage: boolean;
  bossType?: 'boss_warden' | 'boss_archlich' | 'boss_overlord';
  bossName?: string;
  bossSubtitle?: string;
  roomCount: number;
}

export const STAGES: StageConfig[] = [
  { floorIndex: 0, label: '1-1', biome: 'catacombs', isBossStage: false, roomCount: 6 },
  { floorIndex: 1, label: '1-2', biome: 'catacombs', isBossStage: false, roomCount: 7 },
  {
    floorIndex: 2,
    label: '1-3',
    biome: 'catacombs',
    isBossStage: true,
    bossType: 'boss_warden',
    bossName: 'THE IRON WARDEN',
    bossSubtitle: 'Siege Automaton of the Catacombs',
    roomCount: 5,
  },
  { floorIndex: 3, label: '2-1', biome: 'frost', isBossStage: false, roomCount: 7 },
  { floorIndex: 4, label: '2-2', biome: 'frost', isBossStage: false, roomCount: 8 },
  {
    floorIndex: 5,
    label: '2-3',
    biome: 'frost',
    isBossStage: true,
    bossType: 'boss_archlich',
    bossName: 'CRYO ARCHLICH',
    bossSubtitle: 'Sovereign of the Endless Freeze',
    roomCount: 5,
  },
  { floorIndex: 6, label: '3-1', biome: 'citadel', isBossStage: false, roomCount: 8 },
  { floorIndex: 7, label: '3-2', biome: 'citadel', isBossStage: false, roomCount: 8 },
  {
    floorIndex: 8,
    label: '3-3',
    biome: 'citadel',
    isBossStage: true,
    bossType: 'boss_overlord',
    bossName: 'CRIMSON OVERLORD',
    bossSubtitle: 'Lord of the Obsidian Throne',
    roomCount: 5,
  },
];

const STORAGE_KEY = 'ironcrypt_meta_v1';

export const DEFAULT_META: MetaProgress = {
  soulGems: 75, // starter gems so player can try an upgrade or save for a weapon
  upgrades: {
    vitality: 0,
    aegis: 0,
    arcane: 0,
    quickstep: 0,
    sharpshooter: 0,
    scavenger: 0,
  },
  unlockedWeapons: ['rusty_revolver', 'butchers_knife'],
  equippedStarter: 'rusty_revolver',
  bestFloor: '1-1',
  bestFloorIndex: 0,
  totalRuns: 0,
  totalKills: 0,
  bossesDefeated: [],
};

export function loadMetaProgress(): MetaProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_META);
    const parsed = JSON.parse(raw) as Partial<MetaProgress>;
    return {
      ...DEFAULT_META,
      ...parsed,
      upgrades: {
        ...DEFAULT_META.upgrades,
        ...(parsed.upgrades || {}),
      },
      unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? Array.from(new Set(['rusty_revolver', 'butchers_knife', ...parsed.unlockedWeapons]))
        : [...DEFAULT_META.unlockedWeapons],
      bossesDefeated: Array.isArray(parsed.bossesDefeated) ? parsed.bossesDefeated : [],
    };
  } catch {
    return structuredClone(DEFAULT_META);
  }
}

export function saveMetaProgress(meta: MetaProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

export function getUpgradeCost(def: UpgradeDef, currentRank: number): number {
  return def.baseCost + currentRank * def.costStep;
}

export function computePlayerStats(meta: MetaProgress) {
  const u = meta.upgrades;
  return {
    maxHp: 6 + u.vitality,
    maxShield: 5 + u.aegis,
    shieldRegenDelay: Math.max(1.8, 3.6 - u.aegis * 0.3),
    shieldRegenRate: 1.0 + u.aegis * 0.25, // shields per second
    maxEnergy: 200 + u.arcane * 35,
    energyPickupBonus: 1 + u.arcane * 0.15,
    moveSpeed: 162 * (1 + u.quickstep * 0.06),
    dashCooldown: Math.max(0.75, 1.45 * (1 - u.quickstep * 0.1)),
    damageMult: 1 + u.sharpshooter * 0.1,
    critBonus: u.sharpshooter * 5,
    dropMult: 1 + u.scavenger * 0.2,
  };
}
