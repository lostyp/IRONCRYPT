export type GameScreen = 'TITLE_MENU' | 'HUB' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

import type { EndingId, StoryFlags } from './story/types';
import type { InventoryState } from './inventory/types';
import type { Vol1BehaviorId, Vol1ProjectileStyle } from './entities/vol1Mobs';

// Re-export for downstream modules (data.ts, engine, UI) so story types stay
// single-sourced in story/types.ts (bigger's M1 contract).
export type { EndingId, StoryFlags, StoryBossId } from './story/types';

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
  bossUnlock?: string;
  description: string;
  /** M3-A special mechanic key — see weapons/mechanics.ts. */
  mechanic?: string;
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

export type BiomeId = 'catacombs' | 'frost' | 'citadel';

export type HeroId =
  | 'iron_knight'
  | 'blitz_striker'
  | 'aeon_summoner'
  | 'crimson_ronin'
  | 'void_arcanist'
  | 'al_bhed_tinker';

export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  spriteKey: string;
  portraitKey: string;
  accentColor: string;
  skillName: string;
  skillShort: string;
  skillDesc: string;
  skillCooldown: number;
  traitName: string;
  traitDesc: string;
  appearanceNote: string;
  baseHp: number;
  baseShield: number;
  baseEnergy: number;
  baseSpeed: number;
  damageBonus: number;
  critBonus: number;
  energyRegenMult: number;
  dropBonus: number;
  shieldRegenBonus: number;
  secondaryWeaponId: string;
}

/**
 * M5-B: commercial-grade user settings (meta v4 optional extension).
 * Absent field on old saves → DEFAULT_SETTINGS via normalizeSettingsFields.
 */
export interface GameSettings {
  /** Background music slider 0–100 (mute toggle stays the hard override). */
  bgmVolume: number;
  /** Sound-effects slider 0–100 (mute toggle stays the hard override). */
  sfxVolume: number;
  /** Accessibility / motion-sickness guard: false zeroes all screen shake. */
  screenShake: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  bgmVolume: 100,
  sfxVolume: 100,
  screenShake: true,
};

export interface MetaProgress {
  schemaVersion: number; // 3 since the story/progression update
  soulGems: number;
  selectedHero: HeroId;
  upgrades: Record<UpgradeId, number>;
  unlockedWeapons: string[];
  equippedStarter: string;
  unlockedBiomes: BiomeId[];
  bestFloor: string;
  bestFloorIndex: number;
  totalRuns: number;
  totalKills: number;
  bossesDefeated: string[];
  autoAim: boolean;
  /** Cumulative playtime in seconds (10h/20h acceptance metric, docs §5.2). */
  totalPlaySeconds: number;
  /* ---- story / progression (meta v3) ---- */
  storyFlags: StoryFlags;
  seenScripts: string[];
  seenEndings: EndingId[];
  codexUnlocked: string[];
  heroQuestStage: Record<HeroId, number>; // 0..3 per hero
  oathLevel: number; // 0..5
  /* ---- campaign (meta v4, docs ACT30_ENGINEERING_PLAN §3) ---- */
  currentAct: number;
  maxUnlockedAct: number;
  clearedActs: number[];
  heritageRelics: string[];
  actBossesDefeated: string[];
  ariaSaved: boolean;
  throneOffer: 'accepted' | 'refused' | 'stalled' | 'none';
  actBestSeconds: Record<number, number>;
  eliteKills: number;
  /* ---- M3 sanctuary cat anvil (meta v4 extension; absent = 0/default) ---- */
  /** 猫之赐福等级 0..5 (catEvolution.CAT_ANVIL_MAX_LEVEL). */
  catLevel?: number;
  /** 煤球外观色 id (CAT_SKINS; default 0). */
  catSkin?: number;
  /* ---- V1-B M3-C inventory (meta v4 extension; absent = empty bag) ---- */
  /** 背包 / 装备 / 消耗品 / 关键证物 — 读档一律走 normalizeInventoryState. */
  inventory: InventoryState;
  /* ---- V1-D modes (meta v4 optional extension; absent = defaults) ---- */
  /** 6 英雄技能二选一分支（heroes/skillBranches；absent = 全部默认 A 分支）。 */
  heroSkillChoice?: Partial<Record<HeroId, 'a' | 'b'>>;
  /** Boss Rush 最佳通关秒数（键 = 档位 id，当前仅 'vol1'；absent = 无纪录）。 */
  bossRushBestSeconds?: Record<string, number>;
  /* ---- M5-A achievements (meta v4 optional extension; absent = none) ---- */
  /** 已解锁成就的 catalog id 列表（经 normalizeAchievementIds 校验去重）。 */
  unlockedAchievements?: string[];
  /* ---- M5-B user settings (meta v4 optional extension; absent = defaults) ---- */
  /** 音量滑条 / 屏幕震动开关（读档一律走 normalizeSettingsFields 钳制）。 */
  settings?: GameSettings;
  /* ---- V1-Codex bestiary (meta v4 optional extension; absent = {}) ---- */
  /**
   * 卷一「石墓 90 怪图鉴」击杀计数（键 = `VOL1_MOB_BY_ID` 合法 mob id，值 ≥ 1）。
   * 读档一律走 normalizeBestiaryKills：非法键 / 非正数全部丢弃，旧档默认 {}。
   */
  bestiaryKills?: Record<string, number>;
}

export interface BiomePalette {
  id: BiomeId;
  name: string;
  floorA: string;
  floorB: string;
  floorC: string;
  floorCrack: string;
  wallTop: string;
  wallTrim: string;
  wallFace: string;
  wallBorder: string;
  veinColor: string;
  torchGlow: string;
  accent: string;
}

/** V1-A: 'shrine' (圣像房) / 'forge' (重铸熔炉房) — campaign-only safe rooms. */
export type RoomType = 'start' | 'combat' | 'treasure' | 'merchant' | 'portal' | 'boss' | 'event' | 'shrine' | 'forge';

export type TileType = 0 | 1 | 2 | 3; // 0 = void, 1 = stone floor, 2 = wall, 3 = wood floor (hub)

export interface RoomDef {
  id: number;
  gx: number;
  gy: number;
  tx: number;
  ty: number;
  tw: number;
  th: number;
  type: RoomType;
  /** Detached secret room (2-2 / 3-2) — gated behind secret walls. */
  hidden?: boolean;
  /** V1-A shrine room: which statue stands here (`SHRINE_BY_ID` key). */
  shrineId?: string;
  /** V1-A campaign event room: the act-bundle event due here (e.g. 'act01_ev01'). */
  eventId?: string;
  cleared: boolean;
  discovered: boolean;
  visited: boolean;
  active: boolean;
  wave: number;
  maxWaves: number;
  doors: Array<{ x: number; y: number; horizontal: boolean }>;
  torches: Array<{ x: number; y: number }>;
  connections: number[];
}

export type PropType =
  | 'crate'
  | 'pot'
  | 'barrel_red'
  | 'barrel_green'
  | 'pillar'
  | 'anvil'
  | 'forge'
  | 'armory'
  | 'scroll_desk'
  | 'small_desk'
  | 'side_table'
  | 'tool_bin'
  | 'storage_chest'
  | 'wood_chest_tall'
  | 'dummy'
  | 'merchant_npc'
  | 'ice_crystal'
  | 'lava_brazier'
  | 'portal_hub'
  | 'portal_hidden'
  | 'chest'
  | 'chest_open'
  | 'portal_exit'
  | 'secret_wall'
  | 'fragment_beacon'
  | 'shrine_statue'
  | 'forge_anvil';

export type PropInteractAction =
  | 'upgrades'
  | 'armory'
  | 'chronicle'
  | 'enter_dungeon'
  | 'open_chest'
  | 'next_floor'
  | 'collect_fragment'
  | 'open_shrine'
  | 'open_forge'
  | 'cycle_oath'
  | 'start_boss_rush'
  | 'start_boss_rush_vol2'
  | 'start_boss_rush_vol3'
  | 'enter_hidden_boss';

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
  interactAction?: PropInteractAction;
  roomId?: number;
  opened?: boolean;
  isDummy?: boolean;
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
  | 'boss_overlord'
  // V1-Tier1: 卷一 12 位精绘剧情 NPC 专属视觉键（visual-only spriteBase；
  // NPC 无 AI / 绝对免伤，stats 仅作 createEnemy 表占位）。
  | 'npc_vigil'
  | 'npc_archivist'
  | 'npc_quartermaster'
  | 'npc_mera'
  | 'npc_kaelen'
  | 'npc_brokenshield'
  | 'npc_courier'
  | 'npc_darian_echo'
  | 'npc_lampwright_talk'
  | 'npc_blacksmith'
  | 'npc_aria'
  | 'npc_peddler'
  // V1-Tier1: 卷一 10 位幕 Boss 专属精绘视觉键（体积/血量/速度一律由
  // bossCatalog base 经 spawnOpts 覆盖，表内数值仅为 fallback）。
  | 'boss_act01_otto'
  | 'boss_act02_twinfang'
  | 'boss_act03_shade'
  | 'boss_act04_rin'
  | 'boss_act05_cagemaster'
  | 'boss_act06_hall'
  | 'boss_act07_deacon'
  | 'boss_act08_ironvisage'
  | 'boss_act10_lampwright';

/** E2: entity class. 'boss' mirrors isBoss; 'npc' = non-hostile story entity. */
export type EntityClass = 'enemy' | 'elite' | 'boss' | 'npc';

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
  walkPhase?: number;
  moveBlend?: number;
  attackAnim?: number;
  prevStepSign?: number;
  roomId: number;
  enraged: boolean;
  bossPhase2Triggered?: boolean;
  /* ---- E2 entity classes (entities/classes.ts + boss/bossCatalog.ts) ---- */
  /** Defaults to isBoss ? 'boss' : 'enemy' when absent. */
  entityClass?: EntityClass;
  /** Elite rolled affix ids (4–6 from ELITE_AFFIXES). */
  affixes?: string[];
  /** Elite/boss visual scale (elites 1.25–1.35×). */
  scaleMult?: number;
  /** Campaign act-boss catalog key (boss/bossCatalog.ts). */
  catalogKey?: string;
  /** Campaign act provenance (elite kill credit, catalog resolution). */
  campaignAct?: number;
  /* ---- E2 story npc (non-hostile) ---- */
  /** npc id in NPC_REGISTRY. */
  npcId?: string;
  /** Head bubble: '!' near player (press [E]), '…' idle, null hidden. */
  bubble?: '!' | '…' | null;
  bubbleTimer?: number;
  /* ---- Vol 1 Bestiary (90 unique story mobs) ---- */
  mobId?: string;
  behaviorId?: Vol1BehaviorId;
  projectileStyle?: Vol1ProjectileStyle;
  mobColor?: string;
}

export interface Projectile {
  id: number;
  /** Originating weapon id — drives M3-A weapon mechanics. */
  weaponId?: string;
  fromPlayer: boolean;
  kind: WeaponKind | 'enemy_orb' | 'enemy_needle' | 'enemy_fire' | 'enemy_ice_scythe';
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
  spin?: number;
  curveRate?: number;
  curveDecay?: number;
  trail?: Array<{ x: number; y: number }>;
  /** perk_bullet_bounce: this shot already bounced off a wall. */
  bounced?: boolean;
  /** V1-D oath ladder: firing enemy class (boss/elite bullets gain the oath damage bonus). */
  srcClass?: EntityClass;
  /** Vol 1 14-style projectile visual + boomerang/hazard metadata. */
  visualStyle?: Vol1ProjectileStyle;
  boomerang?: boolean;
  originX?: number;
  originY?: number;
  returnTimer?: number;
  spawnPool?: 'poison' | 'fire';
  hitIds: Set<number>;
}

export interface HazardZone {
  id: number;
  kind: 'poison' | 'meteor_telegraph' | 'frost_nova' | 'laser_beam' | 'ember';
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
  /** M5-B ember floors: per-zone cycle offset (seconds) so zones desync. */
  phaseOffsetSec?: number;
}

export type PickupType =
  | 'coin'
  | 'gem'
  | 'energy'
  | 'heart'
  | 'weapon'
  | 'shop_heal'
  | 'shop_energy'
  | 'shop_weapon'
  | 'fragment';

export interface PickupItem {
  id: number;
  type: PickupType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  weaponId?: string;
  /** For type 'fragment': which archive fragment this beacon grants. */
  fragmentId?: 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6';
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
  /** V1-Exploration-Loop: 精英房（末波有精英的战斗房，仅第一卷战役图）→ 地图 ★ 星标。 */
  elite?: boolean;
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
  /** E2: phase-change thresholds as fractions of maxHp, ascending (bar tick lines). */
  phaseMarks?: number[];
  /** V1-Boss-And-Build-Polish: 当前阶段紧凑双语副标题（仅卷一 catalog Boss 填充）。 */
  phaseLabel?: string;
  /** V1-Boss-And-Build-Polish: 阶段切换阈值升序（maxHp 分数，仅卷一 catalog Boss 填充）。 */
  phaseThresholds?: number[];
}

export interface BossIntroInfo {
  /** Visual base for the HUD icon — V2-A: any rig (hidden bosses use frost_mage). */
  bossType: EnemyType;
  name: string;
  subtitle: string;
  accentColor: string;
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
  newlyUnlockedBiomes: string[];
}

export type HubModalType = 'upgrades' | 'armory' | 'chronicle' | 'crypt_gate' | 'heroes' | 'daily' | null;

export interface HudSnapshot {
  mode: 'TITLE_MENU' | 'HUB' | 'PLAYING';
  heroId: HeroId;
  heroName: string;
  heroTitle: string;
  heroAccent: string;
  skillName: string;
  skillShort: string;
  skillActiveRatio: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  dashCooldownRatio: number;
  coins: number;
  runGems: number;
  totalGems: number;
  floorLabel: string;
  floorIndex: number;
  biomeName: string;
  roomStatus: 'SAFE' | 'DANGER' | 'BOSS';
  autoAim: boolean;
  weapons: WeaponDef[];
  activeWeaponIdx: number;
  minimap: MinimapRoom[];
  clearedRooms: number;
  totalRooms: number;
  groundWeapon: GroundWeaponInspect | null;
  interactPrompt: InteractPrompt | null;
  boss: BossHudInfo | null;
  bossIntro: BossIntroInfo | null;
  bannerText: string | null;
  bannerSubtext: string | null;
  kills: number;
  dayNumber: number;
  /** M2 relic bar (HUD row above the skill bar). */
  relics: Array<{ id: string; name: string; desc: string; rarity: string; stacks: number }>;
  activeBuffs: Array<{
    id: string;
    label: string;
    color: string;
    icon: 'sword' | 'shield' | 'coin' | 'bolt' | 'frost' | 'ash';
    /** V1-C: remaining seconds for timed buffs (oil coats) — HUD countdown badge. */
    seconds?: number;
  }>;
}
