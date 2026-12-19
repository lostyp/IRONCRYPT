import {
  BiomeId,
  BiomePalette,
  DEFAULT_SETTINGS,
  EndingId,
  GameSettings,
  HeroDef,
  HeroId,
  MetaProgress,
  UpgradeDef,
  WeaponDef,
} from './types';
import { DEFAULT_STORY_FLAGS, type StoryFlags } from './story/types';
import { storage, loadJsonWithBackup, saveJsonWithBackup, exportSaveJson } from './storage/saveStore';
import type { ResolvedBuildStats } from './build/types';
import { RELIC_BY_ID } from './build/relics';
import { CAMPAIGN_ACTS, HERITAGE_SLOTS_MAX } from './campaign/actMachine';
import { createInventoryState, normalizeInventoryState } from './inventory/equipmentManager';
import { normalizeHeroSkillChoice, resolveHeroSkill } from './heroes/skillBranches';
import { normalizeBossRushRecords } from './modes/oathAndRush';
import { normalizeAchievementIds } from './achievements/catalog';
import { normalizeBestiaryKills } from './entities/vol1Mobs';
import { clampVolumePct } from './audio';

export const TILE_SIZE = 32;

export const HEROES: HeroDef[] = [
  {
    id: 'iron_knight',
    name: 'Sir Rowan',
    title: 'Iron Knight',
    spriteKey: 'hero_iron_knight',
    portraitKey: 'p_iron_knight',
    accentColor: '#f59e0b',
    skillName: 'Phantom Dash',
    skillShort: 'DASH',
    skillDesc: 'Invulnerable high-speed dodge burst leaving spectral cyan afterimages.',
    skillCooldown: 1.45,
    traitName: 'Ironclad Resolve',
    traitDesc: '+1 Max Shield & faster shield recharge delay.',
    appearanceNote: 'Plumed steel sallet helm, glowing amber visor slit, riveted iron plate.',
    baseHp: 6,
    baseShield: 6,
    baseEnergy: 200,
    baseSpeed: 164,
    damageBonus: 0,
    critBonus: 0,
    energyRegenMult: 1.0,
    dropBonus: 0,
    shieldRegenBonus: 0.35,
    secondaryWeaponId: 'butchers_knife',
  },
  {
    id: 'blitz_striker',
    name: 'Kaelen',
    title: 'Blitz Striker',
    spriteKey: 'hero_blitz_striker',
    portraitKey: 'p_blitz_striker',
    accentColor: '#38bdf8',
    skillName: 'Haste Blitz',
    skillShort: 'HASTE',
    skillDesc: 'Chrono-dash forward and enter 3.2s Haste (+38% speed, +45% fire rate).',
    skillCooldown: 4.5,
    traitName: 'Swift Tempo',
    traitDesc: '+12% Move Speed & +8% Critical Chance.',
    appearanceNote: 'Spiky sun-blonde hair, bright sky-blue eyes, yellow-cobalt blitz tunic.',
    baseHp: 6,
    baseShield: 5,
    baseEnergy: 210,
    baseSpeed: 184,
    damageBonus: 0,
    critBonus: 8,
    energyRegenMult: 1.05,
    dropBonus: 0,
    shieldRegenBonus: 0,
    secondaryWeaponId: 'pulse_smg',
  },
  {
    id: 'aeon_summoner',
    name: 'Seraphina',
    title: 'Spirit Summoner',
    spriteKey: 'hero_aeon_summoner',
    portraitKey: 'p_aeon_summoner',
    accentColor: '#22d3ee',
    skillName: 'Valefor Nova',
    skillShort: 'AEON',
    skillDesc: 'Clears nearby enemy bullets, restores +2 Shield & +25 Energy, and fires 6 homing spirit rays.',
    skillCooldown: 5.8,
    traitName: 'Fayth Blessing',
    traitDesc: '+50 Max Energy & +30% Energy orb recovery.',
    appearanceNote: 'Chestnut bob with silver hairpins, emerald & sapphire heterochromia eyes, floral kimono.',
    baseHp: 5,
    baseShield: 6,
    baseEnergy: 250,
    baseSpeed: 162,
    damageBonus: 0.05,
    critBonus: 5,
    energyRegenMult: 1.3,
    dropBonus: 0,
    shieldRegenBonus: 0.15,
    secondaryWeaponId: 'frost_lance',
  },
  {
    id: 'crimson_ronin',
    name: 'Vaelor',
    title: 'Crimson Ronin',
    spriteKey: 'hero_crimson_ronin',
    portraitKey: 'p_crimson_ronin',
    accentColor: '#ef4444',
    skillName: 'Dragon Fang',
    skillShort: 'FANG',
    skillDesc: 'Seismic 360° crimson shockwave crushing nearby foes, erasing bullets & granting super-armor.',
    skillCooldown: 5.0,
    traitName: "Guardian's Might",
    traitDesc: '+2 Max HP & +20% Weapon Damage.',
    appearanceNote: 'Salt-and-pepper hair, round dark shades, scarred brow, high-collared crimson coat.',
    baseHp: 8,
    baseShield: 5,
    baseEnergy: 185,
    baseSpeed: 154,
    damageBonus: 0.2,
    critBonus: 4,
    energyRegenMult: 0.95,
    dropBonus: 0,
    shieldRegenBonus: 0,
    secondaryWeaponId: 'scattergun',
  },
  {
    id: 'void_arcanist',
    name: 'Nyxara',
    title: 'Void Arcanist',
    spriteKey: 'hero_void_arcanist',
    portraitKey: 'p_void_arcanist',
    accentColor: '#c084fc',
    skillName: 'Tri-Element Fury',
    skillShort: 'FURY',
    skillDesc: 'Unleashes 9 homing Fire, Frost, and Lightning arcane orbs that chill, pierce, and explode.',
    skillCooldown: 4.8,
    traitName: 'Arcane Mastery',
    traitDesc: '+15% Damage, +12% Crit Chance & +40 Max Energy.',
    appearanceNote: 'Raven-black updo with gold hairsticks, piercing crimson eyes, fur-trimmed obsidian gown.',
    baseHp: 5,
    baseShield: 5,
    baseEnergy: 240,
    baseSpeed: 158,
    damageBonus: 0.15,
    critBonus: 12,
    energyRegenMult: 1.15,
    dropBonus: 0,
    shieldRegenBonus: 0,
    secondaryWeaponId: 'frost_lance',
  },
  {
    id: 'al_bhed_tinker',
    name: 'Lyra',
    title: 'Machina Tinkerer',
    spriteKey: 'hero_al_bhed_tinker',
    portraitKey: 'p_al_bhed_tinker',
    accentColor: '#4ade80',
    skillName: 'Al Bhed Mix',
    skillShort: 'MIX',
    skillDesc: 'Agile backstep hop while hurling 3 alchemical shock-bombs (Fire blast, Frost slow & Poison cloud).',
    skillCooldown: 4.2,
    traitName: 'Machina Scavenger',
    traitDesc: '+10% Move Speed & +35% Coin and Soul Gem drops.',
    appearanceNote: 'Blonde twin braids, brass green-lens goggles, emerald spiral eyes, vibrant orange scarf.',
    baseHp: 6,
    baseShield: 4,
    baseEnergy: 215,
    baseSpeed: 180,
    damageBonus: 0.05,
    critBonus: 6,
    energyRegenMult: 1.05,
    dropBonus: 0.35,
    shieldRegenBonus: 0,
    secondaryWeaponId: 'venom_crossbow',
  },
];

export const HERO_MAP: Record<HeroId, HeroDef> = Object.fromEntries(
  HEROES.map((h) => [h.id, h])
) as Record<HeroId, HeroDef>;

export function getHeroDef(heroId?: HeroId | string): HeroDef {
  if (heroId && heroId in HERO_MAP) {
    return HERO_MAP[heroId as HeroId];
  }
  return HERO_MAP.iron_knight;
}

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
    projectileSpeed: 470,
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
    meleeRange: 56,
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
    fireRate: 1.55,
    projectileSpeed: 430,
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
    projectileSpeed: 490,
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
    fireRate: 2.35,
    projectileSpeed: 550,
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
    fireRate: 2.05,
    projectileSpeed: 560,
    projectiles: 1,
    pierce: 2,
    color: '#38bdf8',
    accentColor: '#e0f2fe',
    unlockCost: 150,
    bossUnlock: 'The Iron Warden',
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
    projectileSpeed: 550,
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
    fireRate: 1.3,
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
    projectileSpeed: 380,
    projectiles: 1,
    blastRadius: 74,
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
    fireRate: 2.25,
    projectileSpeed: 350,
    projectiles: 3,
    color: '#fbbf24',
    accentColor: '#fffbeb',
    unlockCost: 380,
    bossUnlock: 'Crimson Overlord',
    description: 'Launches three seeking solar orbs that curve relentlessly onto targets.',
  },

  /* ------------------------ M3-A: ten new weapons ------------------------ */
  {
    id: 'thunder_halberd',
    name: 'Thunder Halberd',
    rarity: 'epic',
    kind: 'melee',
    damage: 34,
    energyCost: 10,
    critChance: 12,
    spread: 0,
    fireRate: 1.4,
    projectileSpeed: 0,
    projectiles: 1,
    meleeRange: 92,
    color: '#7dd3fc',
    accentColor: '#facc15',
    unlockCost: 0,
    bossUnlock: 'OATHBREAKER KNIGHT',
    description: 'Wide sweeping halberd; every third strike calls chain lightning that jumps to 3 foes.',
    mechanic: 'chain_lightning',
  },
  {
    id: 'cinderflask_launcher',
    name: 'Cinderflask Launcher',
    rarity: 'epic',
    kind: 'rocket',
    damage: 42,
    energyCost: 18,
    critChance: 10,
    spread: 0,
    fireRate: 0.8,
    projectileSpeed: 260,
    projectiles: 1,
    blastRadius: 70,
    color: '#fb923c',
    accentColor: '#ef4444',
    unlockCost: 60,
    description: 'Lobs flasks that leave a 4-second burning pool, denying ground to the Abyss.',
    mechanic: 'burn_pool',
  },
  {
    id: 'frost_nova_shard',
    name: 'Frostnova Shard',
    rarity: 'rare',
    kind: 'cryo',
    damage: 26,
    energyCost: 12,
    critChance: 14,
    spread: 24,
    fireRate: 1.6,
    projectileSpeed: 420,
    projectiles: 3,
    color: '#67e8f9',
    accentColor: '#a5f3fc',
    unlockCost: 45,
    description: 'Cryo shards that chill on hit; the third shard on a target freezes it solid.',
    mechanic: 'frost_stack',
  },
  {
    id: 'ricochet_chakram',
    name: 'Razor Chakram',
    rarity: 'rare',
    kind: 'bullet',
    damage: 18,
    energyCost: 6,
    critChance: 15,
    spread: 0,
    fireRate: 2.2,
    projectileSpeed: 520,
    projectiles: 1,
    pierce: 1,
    color: '#f43f5e',
    accentColor: '#fecdd3',
    unlockCost: 45,
    description: 'A heavy disc that ricochets off walls up to four times at 80% damage.',
    mechanic: 'ricochet',
  },
  {
    id: 'spirit_whistle',
    name: 'Spirit Whistle',
    rarity: 'rare',
    kind: 'homing',
    damage: 14,
    energyCost: 14,
    critChance: 12,
    spread: 0,
    fireRate: 1.2,
    projectileSpeed: 300,
    projectiles: 1,
    color: '#a5f3fc',
    accentColor: '#67e8f9',
    unlockCost: 45,
    description: 'Homing wraiths; each kill whistles up a temporary spirit to fight for you.',
    mechanic: 'spirit_on_kill',
  },
  {
    id: 'bloodletter_whip',
    name: 'Bloodletter Lash',
    rarity: 'epic',
    kind: 'melee',
    damage: 28,
    energyCost: 8,
    critChance: 15,
    spread: 0,
    fireRate: 1.8,
    projectileSpeed: 0,
    projectiles: 1,
    pierce: 2,
    meleeRange: 84,
    color: '#f43f5e',
    accentColor: '#fda4af',
    unlockCost: 60,
    description: 'Mid-range lash that pierces two foes; crit kills restore 1 HP twice per room.',
    mechanic: 'crit_kill_heal',
  },
  {
    id: 'gravity_censer',
    name: 'Gravity Censer',
    rarity: 'epic',
    kind: 'rocket',
    damage: 12,
    energyCost: 22,
    critChance: 10,
    spread: 0,
    fireRate: 0.6,
    projectileSpeed: 240,
    projectiles: 1,
    blastRadius: 120,
    color: '#a78bfa',
    accentColor: '#c4b5fd',
    unlockCost: 75,
    description: 'Censers drag foes into a gravity well, then detonate for massive damage.',
    mechanic: 'gravity_well',
  },
  {
    id: 'obsidian_fan',
    name: 'Obsidian Fan',
    rarity: 'rare',
    kind: 'spread',
    damage: 11,
    energyCost: 6,
    critChance: 18,
    spread: 26,
    fireRate: 2.6,
    projectileSpeed: 480,
    projectiles: 3,
    color: '#c4b5fd',
    accentColor: '#7c3aed',
    unlockCost: 45,
    description: 'Three piercing obsidian knives; crits loose one extra knife free of charge.',
    mechanic: 'crit_extra_projectile',
  },
  {
    id: 'echo_longbow',
    name: 'Echo Longbow',
    rarity: 'epic',
    kind: 'laser',
    damage: 55,
    energyCost: 16,
    critChance: 20,
    spread: 0,
    fireRate: 0.9,
    projectileSpeed: 700,
    projectiles: 1,
    pierce: 999,
    color: '#38bdf8',
    accentColor: '#bae6fd',
    unlockCost: 75,
    description: 'Hold to draw a piercing echo beam; kills ring out an 80px sonic boom.',
    mechanic: 'charge_pierce',
  },
  {
    id: 'solar_thurible',
    name: 'Solar Thurible',
    rarity: 'legendary',
    kind: 'homing',
    damage: 16,
    energyCost: 20,
    critChance: 15,
    spread: 0,
    fireRate: 1.1,
    projectileSpeed: 340,
    projectiles: 1,
    color: '#facc15',
    accentColor: '#fb923c',
    unlockCost: 0,
    bossUnlock: 'ABYSS ECHO',
    description: 'Summons three orbiting solar flames that hunt the Abyss on their own.',
    mechanic: 'orbit_shots',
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
    floorA: '#3e424b',
    floorB: '#363a42',
    floorC: '#454a54',
    floorCrack: '#24272e',
    wallTop: '#5b616e',
    wallTrim: '#727988',
    wallFace: '#2e313a',
    wallBorder: '#15171c',
    veinColor: '#2c3038',
    torchGlow: 'rgba(255, 166, 58, 0.25)',
    accent: '#f59e0b',
  },
  frost: {
    id: 'frost',
    name: 'Frost Crypt',
    floorA: '#2c4159',
    floorB: '#25384d',
    floorC: '#344c66',
    floorCrack: '#172536',
    wallTop: '#507294',
    wallTrim: '#78a5cc',
    wallFace: '#1f3145',
    wallBorder: '#0f1a26',
    veinColor: '#67d2ff',
    torchGlow: 'rgba(56, 204, 255, 0.28)',
    accent: '#38bdf8',
  },
  citadel: {
    id: 'citadel',
    name: 'Obsidian Citadel',
    floorA: '#3b282d',
    floorB: '#312025',
    floorC: '#442f35',
    floorCrack: '#1d1115',
    wallTop: '#5e3f47',
    wallTrim: '#7c535d',
    wallFace: '#291a1f',
    wallBorder: '#140b0e',
    veinColor: '#f97316',
    torchGlow: 'rgba(255, 92, 58, 0.28)',
    accent: '#f43f5e',
  },
};

export interface BiomeShortcutDef {
  biome: BiomeId;
  name: string;
  startFloorIndex: number;
  floorRange: string;
  bossName: string;
  unlockHint: string;
  startingCoins: number;
  accentColor: string;
}

export const BIOME_SHORTCUTS: BiomeShortcutDef[] = [
  {
    biome: 'catacombs',
    name: 'Stone Catacombs',
    startFloorIndex: 0,
    floorRange: '1-1 → 1-3',
    bossName: 'THE IRON WARDEN',
    unlockHint: 'Always unlocked',
    startingCoins: 0,
    accentColor: '#f59e0b',
  },
  {
    biome: 'frost',
    name: 'Frost Crypt',
    startFloorIndex: 3,
    floorRange: '2-1 → 2-3',
    bossName: 'CRYO ARCHLICH',
    unlockHint: 'Defeat The Iron Warden (Floor 1-3)',
    startingCoins: 45,
    accentColor: '#38bdf8',
  },
  {
    biome: 'citadel',
    name: 'Obsidian Citadel',
    startFloorIndex: 6,
    floorRange: '3-1 → 3-3',
    bossName: 'CRIMSON OVERLORD',
    unlockHint: 'Defeat Cryo Archlich (Floor 2-3)',
    startingCoins: 90,
    accentColor: '#f43f5e',
  },
];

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

const STORAGE_KEY = 'ironcrypt_meta_v4';
const PRE_V4_KEYS = ['ironcrypt_meta_v3', 'ironcrypt_meta_v2', 'ironcrypt_meta_v1'] as const;
/** Cascade: unreadable/missing v3 falls back to v2, then v1 (older saves migrate up). */

/** Save schema version — aligned with STORAGE_KEY `ironcrypt_meta_v4` (E1-b). */
export const SCHEMA_VERSION = 4;

export const DEFAULT_META: MetaProgress = {
  schemaVersion: SCHEMA_VERSION,
  soulGems: 75,
  selectedHero: 'iron_knight',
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
  unlockedBiomes: ['catacombs'],
  bestFloor: '1-1',
  bestFloorIndex: 0,
  totalRuns: 0,
  totalKills: 0,
  bossesDefeated: [],
  autoAim: false,
  totalPlaySeconds: 0,
  storyFlags: { ...DEFAULT_STORY_FLAGS, fragments: [], clues: [] },
  seenScripts: [],
  seenEndings: [],
  codexUnlocked: [],
  heroQuestStage: {
    iron_knight: 0,
    blitz_striker: 0,
    aeon_summoner: 0,
    crimson_ronin: 0,
    void_arcanist: 0,
    al_bhed_tinker: 0,
  },
  oathLevel: 0,
  currentAct: 1,
  maxUnlockedAct: 1,
  clearedActs: [],
  heritageRelics: [],
  actBossesDefeated: [],
  ariaSaved: false,
  throneOffer: 'none' as const,
  actBestSeconds: {},
  eliteKills: 0,
  // V1-Playtest-Fix: 新存档入门体验包 — Act 01 打开背包即可立即体验
  // 暗黑换装与组合（3 件入门装备 + 1 把错开初始武器的备用武器 + 2 血瓶）。
  inventory: {
    equipped: {},
    bagEquipment: ['eq_iron_sallet', 'eq_recruit_brigandine', 'eq_march_boots'],
    bagWeapons: [{ uid: 'bw_seed_scattergun', weaponId: 'scattergun' }],
    consumables: { cons_crimson_vial: 2 },
    keyItems: [],
  },
  settings: { ...DEFAULT_SETTINGS },
};

const HERO_IDS: HeroId[] = [
  'iron_knight',
  'blitz_striker',
  'aeon_summoner',
  'crimson_ronin',
  'void_arcanist',
  'al_bhed_tinker',
];

/**
 * Normalize story fields coming from a v1/v2 (pre-story) save or a partial v3.
 * v1/v2 saves carry none of these — every field gets its neutral default so
 * old progress (gems, upgrades, bosses) is preserved without loss.
 */
export function normalizeStoryFields(parsed: Partial<MetaProgress>): Pick<
  MetaProgress,
  'storyFlags' | 'seenScripts' | 'seenEndings' | 'codexUnlocked' | 'heroQuestStage' | 'oathLevel'
> {
  const f = (parsed.storyFlags || {}) as Partial<MetaProgress['storyFlags']>;
  const stageSrc = parsed.heroQuestStage || ({} as Record<HeroId, number>);
  const heroQuestStage = {} as Record<HeroId, number>;
  for (const id of HERO_IDS) {
    const v = Number(stageSrc[id]);
    heroQuestStage[id] = Number.isFinite(v) ? Math.min(3, Math.max(0, Math.round(v))) : 0;
  }
  const oath = Number(parsed.oathLevel);
  const validEndings: EndingId[] = ['hero', 'tragic', 'redemption', 'abyss'];
  return {
    storyFlags: {
      ...DEFAULT_STORY_FLAGS,
      ...f,
      fragments: Array.isArray(f.fragments) ? f.fragments.filter((x) => typeof x === 'string') : [],
      clues: Array.isArray((f as Partial<StoryFlags>).clues)
        ? (f as StoryFlags).clues.filter((x) => typeof x === 'string')
        : [],
    },
    seenScripts: Array.isArray(parsed.seenScripts)
      ? parsed.seenScripts.filter((x) => typeof x === 'string')
      : [],
    seenEndings: Array.isArray(parsed.seenEndings)
      ? parsed.seenEndings.filter((x): x is EndingId => validEndings.includes(x as EndingId))
      : [],
    codexUnlocked: Array.isArray(parsed.codexUnlocked)
      ? parsed.codexUnlocked.filter((x) => typeof x === 'string')
      : [],
    heroQuestStage,
    oathLevel: Number.isFinite(oath) ? Math.min(5, Math.max(0, Math.round(oath))) : 0,
  };
}

/**
 * E1-b: normalize the campaign (meta v4) fields coming from a v4 save or a
 * v3/v2/v1 migration. Old saves carry none of these — every field gets its
 * neutral default; corrupt/partial values are clamped (acts 1..30, relic ids
 * validated, heritage slots capped, eliteKills ≥ 0).
 */
export function normalizeCampaignFields(parsed: Partial<MetaProgress>): Pick<
  MetaProgress,
  | 'currentAct'
  | 'maxUnlockedAct'
  | 'clearedActs'
  | 'heritageRelics'
  | 'actBossesDefeated'
  | 'ariaSaved'
  | 'throneOffer'
  | 'actBestSeconds'
  | 'eliteKills'
> {
  const TOTAL_ACTS = CAMPAIGN_ACTS.length;
  const intOf = (v: unknown): number => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : NaN;
  };
  const clampInt = (v: unknown, lo: number, hi: number): number => {
    const n = intOf(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : NaN;
  };
  /** Garbage protection: keep only genuinely in-range ints (out-of-range drops, not clamps). */
  const inRangeInt = (v: unknown, lo: number, hi: number): number => {
    const n = intOf(v);
    return Number.isFinite(n) && n >= lo && n <= hi ? n : NaN;
  };

  const currentAct = clampInt(parsed.currentAct, 1, TOTAL_ACTS) || 1;
  const maxUnlockedAct = Math.max(currentAct, clampInt(parsed.maxUnlockedAct, 1, TOTAL_ACTS) || 1);
  const clearedActs = Array.isArray(parsed.clearedActs)
    ? Array.from(
        new Set(
          parsed.clearedActs
            .map((v) => inRangeInt(v, 1, TOTAL_ACTS))
            .filter((n) => Number.isFinite(n)),
        ),
      ).sort((a, b) => a - b)
    : [];
  const heritageRelics = Array.isArray(parsed.heritageRelics)
    ? Array.from(
        new Set(parsed.heritageRelics.filter((x): x is string => typeof x === 'string' && x in RELIC_BY_ID)),
      ).slice(0, HERITAGE_SLOTS_MAX)
    : [];
  const actBossesDefeated = Array.isArray(parsed.actBossesDefeated)
    ? Array.from(new Set(parsed.actBossesDefeated.filter((x) => typeof x === 'string' && x.length > 0)))
    : [];
  const ariaSaved = Boolean(parsed.ariaSaved);
  const throneOffer =
    parsed.throneOffer === 'accepted' || parsed.throneOffer === 'refused' || parsed.throneOffer === 'stalled'
      ? parsed.throneOffer
      : ('none' as const);
  const actBestSeconds: Record<number, number> = {};
  if (parsed.actBestSeconds && typeof parsed.actBestSeconds === 'object') {
    for (const [k, v] of Object.entries(parsed.actBestSeconds as Record<string, unknown>)) {
      const act = inRangeInt(k, 1, TOTAL_ACTS);
      const secs = Number(v);
      if (Number.isFinite(act) && Number.isFinite(secs) && secs > 0) actBestSeconds[act] = secs;
    }
  }
  const eliteKills = Math.max(0, clampInt(parsed.eliteKills, 0, Number.MAX_SAFE_INTEGER) || 0);

  return {
    currentAct,
    maxUnlockedAct,
    clearedActs,
    heritageRelics,
    actBossesDefeated,
    ariaSaved,
    throneOffer,
    actBestSeconds,
    eliteKills,
  };
}

/**
 * M5-B: normalize user settings from a v4 save (old saves without the field
 * → 100/100/shake-on defaults; partial settings → per-field defaults;
 * volumes clamped 0..100, screenShake strictly boolean).
 */
export function normalizeSettingsFields(parsed: Partial<MetaProgress>): GameSettings {
  const raw = parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : ({} as Partial<GameSettings>);
  return {
    bgmVolume: raw.bgmVolume === undefined ? DEFAULT_SETTINGS.bgmVolume : clampVolumePct(raw.bgmVolume),
    sfxVolume: raw.sfxVolume === undefined ? DEFAULT_SETTINGS.sfxVolume : clampVolumePct(raw.sfxVolume),
    screenShake: raw.screenShake === undefined ? DEFAULT_SETTINGS.screenShake : Boolean(raw.screenShake),
  };
}

export function loadMetaProgress(): MetaProgress {
  try {
    // V1-E: 主档走 `.bak` 镜像通道 — 主档 JSON 损坏时自动回退镜像并自愈；
    // 镜像也无效时再试 pre-v4 旧键（迁移路径保持不变）。
    const parsed = loadJsonWithBackup(storage, STORAGE_KEY);
    if (parsed) return normalizeMetaProgress(parsed as Partial<MetaProgress>);

    const legacyRaw = PRE_V4_KEYS.map((k) => storage.getItem(k)).find(Boolean);
    if (!legacyRaw) return structuredClone(DEFAULT_META);
    try {
      return normalizeMetaProgress(JSON.parse(legacyRaw) as Partial<MetaProgress>);
    } catch {
      return structuredClone(DEFAULT_META);
    }
  } catch {
    return structuredClone(DEFAULT_META);
  }
}

/**
 * V1-E: meta 全量钳制管线（loadMetaProgress 与 importSaveJson 共用的
 * 纯函数）— 老档缺字段 / 手改垃圾值 / 越界值全部收敛到安全默认。
 */
export function normalizeMetaProgress(parsed: Partial<MetaProgress>): MetaProgress {
  const unlockedBiomes: BiomeId[] = Array.isArray(parsed.unlockedBiomes)
    ? Array.from(new Set<BiomeId>(['catacombs', ...parsed.unlockedBiomes]))
    : ['catacombs'];

  // Automatically grant biome shortcuts if matching bosses were already defeated
  const defeated = Array.isArray(parsed.bossesDefeated) ? parsed.bossesDefeated : [];
  if (defeated.includes('THE IRON WARDEN') && !unlockedBiomes.includes('frost')) {
    unlockedBiomes.push('frost');
  }
  if (defeated.includes('CRYO ARCHLICH') && !unlockedBiomes.includes('citadel')) {
    unlockedBiomes.push('citadel');
  }

  const validHero: HeroId =
    parsed.selectedHero && parsed.selectedHero in HERO_MAP
      ? parsed.selectedHero
      : 'iron_knight';

  return {
    ...DEFAULT_META,
    ...parsed,
    selectedHero: validHero,
    upgrades: {
      ...DEFAULT_META.upgrades,
      ...(parsed.upgrades || {}),
    },
    unlockedWeapons:
      Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? Array.from(new Set(['rusty_revolver', 'butchers_knife', ...parsed.unlockedWeapons]))
        : [...DEFAULT_META.unlockedWeapons],
    unlockedBiomes,
    bossesDefeated: defeated,
    autoAim: Boolean(parsed.autoAim),
    totalPlaySeconds: Math.max(0, Number(parsed.totalPlaySeconds) || 0),
    ...normalizeStoryFields(parsed),
    ...normalizeCampaignFields(parsed),
    // V1-B: bag always normalized (old v4 saves without it → empty bag;
    // corrupt/hand-edited bags are clamped, never crash).
    inventory: normalizeInventoryState(parsed.inventory),
    // V1-D: hero skill branches + boss rush records normalized (old v4
    // saves without them → all-A branches / no record; garbage clamped).
    heroSkillChoice: normalizeHeroSkillChoice(parsed.heroSkillChoice),
    bossRushBestSeconds: normalizeBossRushRecords(parsed.bossRushBestSeconds),
    // M5-A: achievement ids validated against the catalog (old v4 saves
    // without the field → none; hand-edited garbage ids dropped, deduped).
    unlockedAchievements: normalizeAchievementIds(parsed.unlockedAchievements),
    // M5-B: user settings clamped (old v4 saves without the field →
    // 100/100/shake-on; garbage volumes clamped, shake strictly boolean).
    settings: normalizeSettingsFields(parsed),
    // V1-Codex: 90-mob bestiary kill counts validated against VOL1_MOB_BY_ID
    // (old v4 saves without the field → {}; unknown ids / non-positive counts
    // dropped — export/import roundtrip is lossless for the survivors).
    bestiaryKills: normalizeBestiaryKills(parsed.bestiaryKills),
  };
}

export function saveMetaProgress(meta: MetaProgress): void {
  try {
    // V1-E: canonical v4 JSON + `.bak` 镜像（Steam Cloud 磁盘存档前置）。
    saveJsonWithBackup(storage, STORAGE_KEY, exportSaveJson(meta));
  } catch {
    // Ignore storage quota errors
  }
}

export function getUpgradeCost(def: UpgradeDef, currentRank: number): number {
  return def.baseCost + currentRank * def.costStep;
}

export function computePlayerStats(meta: MetaProgress) {
  const u = meta.upgrades;
  const hero = getHeroDef(meta.selectedHero);
  // V1-D: active-skill cooldown follows the chosen skill branch (圣所英雄台
  // 二选一；absent → branch A = legacy HeroDef.skillCooldown parity).
  const branchSkill = resolveHeroSkill(hero.id, meta.heroSkillChoice?.[hero.id]);
  return {
    hero,
    /** V1-D: resolved active skill branch def (HUD name/cooldown source). */
    skillBranch: branchSkill,
    maxHp: hero.baseHp + u.vitality,
    maxShield: hero.baseShield + u.aegis,
    shieldRegenDelay: Math.max(1.5, 3.6 - u.aegis * 0.3 - hero.shieldRegenBonus),
    shieldRegenRate: 1.0 + u.aegis * 0.25 + hero.shieldRegenBonus * 0.6,
    maxEnergy: hero.baseEnergy + u.arcane * 35,
    energyPickupBonus: hero.energyRegenMult + u.arcane * 0.15,
    moveSpeed: hero.baseSpeed * (1 + u.quickstep * 0.06),
    dashCooldown: Math.max(0.75, branchSkill.cooldown * (1 - u.quickstep * 0.1)),
    damageMult: 1 + hero.damageBonus + u.sharpshooter * 0.1,
    critBonus: hero.critBonus + u.sharpshooter * 5,
    dropMult: 1 + hero.dropBonus + u.scavenger * 0.2,
  };
}

/**
 * M2 Build layer (docs/M2_BUILD_ARCHITECTURE_DRAFT.md §2.1):
 * base → upgrades (computePlayerStats) → build modifiers → hard caps.
 * Order matters: additive bonuses fold into the matching multiplier once.
 */
export function computeRunStats(
  meta: MetaProgress,
  build: ResolvedBuildStats,
  dynamicDamageBonus: number = 0,
) {
  const base = computePlayerStats(meta);
  return {
    ...base,
    maxHp: base.maxHp + build.maxHpBonus,
    maxShield: base.maxShield + build.maxShieldBonus,
    shieldRegenDelay: Math.max(
      0.8,
      base.shieldRegenDelay * Math.min(1, build.shieldDelayMult) + build.shieldDelayBonus,
    ),
    shieldRegenRate: base.shieldRegenRate * build.shieldRegenMult,
    maxEnergy: base.maxEnergy + build.maxEnergyBonus,
    moveSpeed: base.moveSpeed * build.moveSpeedMult,
    // skill/dash CD both clamped in BuildManager (≤55% reduction each)
    dashCooldown: Math.max(0.35, base.dashCooldown * build.dashCdMult * build.skillCdMult),
    // damage: upgrades mult × (1 + additive build bonus + dynamic summons)
    damageMult: (base.damageMult + build.damageMult) * (1 + dynamicDamageBonus),
    critBonus: base.critBonus + build.critChance,
    dropMult: base.dropMult * build.goldMult,
    gemMult: build.soulGemMult,
    pickupRadiusMult: build.pickupRadiusMult,
    petDamageMult: build.petDamageMult,
    fireRateMult: build.fireRateMult,
  };
}
