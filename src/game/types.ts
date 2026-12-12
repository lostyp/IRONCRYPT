export type GameScreen = 'TITLE_MENU' | 'HUB' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type WeaponRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type WeaponKind = 'bullet' | 'spread' | 'melee' | 'laser' | 'rocket' | 'homing' | 'poison' | 'cryo';

export interface WeaponDef {
  id: string;
  name: string;
  rarity: WeaponRarity;
  kind: WeaponKind;
  damage: number;
  energyCost: number;
  critChance: number; // 0-100 integer percent
  spread: number; // degrees
  fireRate: number; // shots per second
  projectileSpeed: number;
  projectiles: number;
  pierce?: number;
  blastRadius?: number;
  meleeRange?: number;
  color: string;
  accentColor: string;
  unlockCost: number; // 0 = unlocked by default, >0 = Soul Gems
  bossUnlock?: string; // optional boss name hint
  description: string;
}

export type UpgradeId = 'vitality' | 'aegis' | 'arcane' | 'quickstep' | 'sharpshooter' | 'scavenger';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
  effectPerRank: string;
}

export interface MetaProgress {
  soulGems: number;
  upgrades: Record<UpgradeId, number>;
  unlockedWeapons: string[];
  equippedStarter: string;
  bestFloor: string;
  bestFloorIndex: number;
  totalRuns: number;
  totalKills: number;
  bossesDefeated: string[];
}

export type BiomeId = 'catacombs' | 'frost' | 'citadel';

export interface BiomePalette {
  id: BiomeId;
  name: string;
  floorA: string;
  floorB: string;
  floorCrack: string;
  wallTop: string;
  wallFace: string;
  wallBorder: string;
  torchGlow: string;
  accent: string;
}

export type RoomType = 'start' | 'combat' | 'treasure' | 'merchant' | 'portal' | 'boss';

export type TileType = 0 | 1 | 2 | 3; // 0 = void, 1 = floor, 2 = wall, 3 = wood floor (hub)

export interface RoomDef {
  id: number;
  gx: number;
  gy: number;
  tx: number; // top-left tile x
  ty: number; // top-left tile y
  tw: number; // width in tiles
  th: number; // height in tiles
  type: RoomType;
  cleared: boolean;
  discovered: boolean;
  visited: boolean;
  active: boolean;
  wave: number;
  maxWaves: number;
  doors: Array<{ x: number; y: number; horizontal: boolean }>;
  torches: Array<{ x: number; y: number }>;
  connections: number[]; // connected room ids
}

export type PropType = 'crate' | 'barrel_red' | 'barrel_green' | 'pillar' | 'banner' | 'anvil' | 'armory' | 'portal_hub' | 'chest' | 'chest_open' | 'portal_exit';

export interface WorldProp {
  id: number;
  type: PropType;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  solid: boolean;
  destructible: boolean;
  hitFlash: number;
  label?: string;
  interactAction?: 'upgrades' | 'armory' | 'enter_dungeon' | 'open_chest' | 'next_floor';
  roomId?: number;
  opened?: boolean;
}

export type EnemyType =
  | 'goblin_grunt'
  | 'goblin_sniper'
  | 'bone_knight'
  | 'flame_imp'
  | 'frost_mage'
  | 'cursed_turret'
  | 'slime_bomber'
  | 'citadel_heavy'
  | 'boss_warden'
  | 'boss_archlich'
  | 'boss_overlord';

export interface EnemyEntity {
  id: number;
  type: EnemyType;
  isBoss: boolean;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  facing: number;
  state: 'spawning' | 'idle' | 'chase' | 'windup' | 'attack' | 'charge' | 'recover';
  stateTimer: number;
  attackCooldown: number;
  patternIndex: number;
  aimAngle: number;
  targetX: number;
  targetY: number;
  hitFlash: number;
  slowTimer: number;
  poisonTimer: number;
  poisonTick: number;
  animTime: number;
  roomId: number;
  enraged: boolean;
  bossPhase2Triggered?: boolean;
}

export interface Projectile {
  id: number;
  fromPlayer: boolean;
  kind: WeaponKind | 'enemy_orb' | 'enemy_needle' | 'enemy_fire';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  crit: boolean;
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
  pierceLeft: number;
  blastRadius: number;
  homing?: boolean;
  hitIds: Set<number>;
}

export interface HazardZone {
  id: number;
  kind: 'poison' | 'meteor_telegraph' | 'frost_nova' | 'laser_beam';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
  tickTimer: number;
  fromPlayer: boolean;
}

export type PickupType = 'coin' | 'gem' | 'energy' | 'heart' | 'weapon' | 'shop_heal' | 'shop_energy' | 'shop_weapon';

export interface PickupItem {
  id: number;
  type: PickupType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  weaponId?: string;
  price?: number;
  bobOffset: number;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
  fade?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface MinimapRoom {
  id: number;
  gx: number;
  gy: number;
  type: RoomType;
  discovered: boolean;
  visited: boolean;
  cleared: boolean;
  current: boolean;
  connections: Array<{ gx: number; gy: number }>;
}

export interface GroundWeaponInspect {
  weapon: WeaponDef;
  price?: number;
  canAfford: boolean;
}

export interface InteractPrompt {
  label: string;
  sublabel?: string;
  price?: number;
  canAfford?: boolean;
}

export interface BossHudInfo {
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  enraged: boolean;
}

export interface RunSummary {
  victory: boolean;
  floorLabel: string;
  kills: number;
  bossesSlain: number;
  coinsEarned: number;
  gemsEarned: number;
  bonusGems: number;
  timeSeconds: number;
  weaponsUsed: string[];
  newlyUnlockedWeapons: string[];
}

export interface HudSnapshot {
  mode: 'TITLE_MENU' | 'HUB' | 'PLAYING';
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  dashCooldownRatio: number; // 0 = ready, 1 = full cd
  coins: number;
  runGems: number;
  totalGems: number;
  floorLabel: string;
  biomeName: string;
  weapons: WeaponDef[];
  activeWeaponIdx: number;
  minimap: MinimapRoom[];
  groundWeapon: GroundWeaponInspect | null;
  interactPrompt: InteractPrompt | null;
  boss: BossHudInfo | null;
  bannerText: string | null;
  bannerSubtext: string | null;
  kills: number;
}
