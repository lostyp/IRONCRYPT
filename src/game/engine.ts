import { audio } from './audio';
import { setInputMode } from './input/inputMode';
import {
  computeFacingDir,
  resolveActorEmote,
  resolveStageFocus,
  resolveStageZoomTarget,
  stepStageCamera,
  type StageAnchor,
  type StageBeatInfo,
  type StageEmote,
} from './cutscene/stageChoreography';
import {
  getKnightWeaponMuzzleWorldPos,
  getWeaponRigSpec,
  KnightPoseInput,
  renderArticulatedKnight,
} from './characterRig';
import { computePlayerStats, computeRunStats, RARITY_COLORS, STAGES, TILE_SIZE, WEAPON_MAP, WEAPONS } from './data';
import { BuildManager, type BuildEffect, type DamageTargetCtx } from './build/buildManager';
import { buildBossRushArena, buildHubWorld, GeneratedFloor, generateDungeonFloor, generateCampaignFloor } from './dungeon';
import { isAdvancedMechanic, resolveHeroSkill, type HeroSkillBranchDef } from './heroes/skillBranches';
import {
  BOSS_RUSH_VOL1,
  BOSS_RUSH_BREATH_ENERGY_PCT,
  BOSS_RUSH_BREATH_SHIELD,
  bossRushBreathApply,
  bossRushClearBonusGems,
  bossRushInterlude,
  bossRushSupplyIndex,
  bossRushDef,
  bossRushStageLabel,
  BOSS_RUSH_VOL1_ID,
  effectiveOathLevel,
  isBossRushTierUnlocked,
  isBossRushVol1Unlocked,
  isBossRushVol2Unlocked,
  isBossRushVol3Unlocked,
  isOathUnlocked,
  normalizeOathLevel,
  oathDamageBonus,
  oathLevelDef,
  OATH_MAX_LEVEL,
  settleBossRushRecord,
  type BossRushTierId,
} from './modes/oathAndRush';
import {
  ELITE_AFFIX_BY_ID,
  eliteDamageTakenMult,
  eliteEnrageBelow,
  eliteExtraBullets,
  eliteHpMult,
  eliteNameplate,
  eliteAffixRangeForVolume,
  eliteScaleMult,
  eliteSpeedMult,
  HUB_NPC_REGISTRY,
  anyNpcDef,
  hubNpcDef,
  NPC_REGISTRY,
  npcBubbleState,
  npcDef,
  rollEliteAffixes,
  type NpcDef,
} from './entities/classes';
import { hubNpcLine } from './hubStory';
import {
  drawEliteHpBar,
  drawEliteNameplate,
  drawEliteRuneRing,
  drawEliteBackCape,
  drawEliteTraitsAndVfx,
  drawNpcBubble,
  drawBossRuneCircle,
  drawBossGlowOutline,
  drawBossChargeTrail,
  drawBossCrownPlate,
  drawBossTelegraph,
  renderVol1Projectile,
  type BossTelegraphFx,
} from './entities/render';
import {
  formatVol1EliteNameplate,
  pickVol1MobForAct,
  tickBestiaryKill,
  VOL1_MOB_BY_ID,
  VOL1_MOBS,
  type Vol1BehaviorId,
  type Vol1MobDef,
  type Vol1ProjectileStyle,
} from './entities/vol1Mobs';
import { getVol1DungeonTheme } from './world/vol1DungeonThemes';
// V3-A: localized boss display names (HP bar / intro card, zh 不再恒显英文)
// V1-Boss-And-Build-Polish: + bossPhaseHudInfo（多阶段血条 HUD 信息，仅卷一调用）
import { bossDisplayText, bossPhaseHudInfo } from './boss/bossDisplay';
// V3-A: Act 27 hidden rift story gate (crimsonPact + ≥4 fragments)
import { hiddenRiftOpen } from './story/flagQuery';
import { initBossPatternRuntime, runBossPatterns, type BossPatternRuntime } from './boss/patternRunner';
import {
  bossCollisionRadiusMult,
  bossVisualScale,
  bossEntry,
  bossPhaseTicks,
  type BossCatalogEntry,
  type BossPatternStep,
} from './boss/bossCatalog';
import {
  BAG_WEAPON_CAP,
  type BagWeaponEntry,
} from './inventory/types';
import {
  addBagWeapon,
  equipBagWeapon,
  salvageBagWeapon,
} from './inventory/equipmentManager';
import { ACT_BUNDLES_BY_ACT } from './story/acts';
import { actBossKey, actConfig, actFloorConfigs, advanceAct, hiddenBossKey, normalizeHeritageRelics, routeExitDoor } from './campaign/actMachine';
import {
  emberCycleSec,
  emberPhaseFromTimer,
  emberZoneLayout,
  type EnvModifierDef,
  frostSurgeAt,
  resolveEnvModifier,
} from './world/envModifiers';
import { applyCutsceneChoiceSet } from './cutscene/director';
import { filterChoicesByFlag } from './inventory/lootGrant';
import {
  activeEquipmentModifiers,
  createInventoryState,
  equipItem,
  normalizeInventoryState,
  salvageDuplicateEquipment,
  salvageEquipment,
  unequipSlot,
  useConsumable,
} from './inventory/equipmentManager';
import type { EquipSlot, InventoryState } from './inventory/types';
import { CONSUMABLE_BY_ID, EQUIPMENT_BY_ID, KEY_ITEM_BY_ID, VOL1_EQUIPMENT } from './inventory/vol1Items';
import { bossDropsForAct, eventRewardForChoice, type LootDrop } from './inventory/vol1LootTable';
import { dropRequiresMet, grantLootItem, rollEliteDrop } from './inventory/lootGrant';
import { dropPillarSpec } from './inventory/lootFx';
import {
  dailyBuildModifiers,
  dailyEngineParams,
  dailyScore,
  isDailyUnlocked,
  NEUTRAL_DAILY_PARAMS,
  todayDateKey,
  type DailyEngineParams,
} from './daily/dailyRun';
import { LocalLeaderboardProvider, pickDailyFactorSet, type DailyFactorSet } from './daily/factors';
import { createWebLeaderboardStore } from './daily/dailyRun';
import { t, getLanguage, tBiome, tBoss, tBossByName, tf, tHero, tPropLabel, tWeapon } from './i18n';
import {
  renderArticulatedCat,
  renderArticulatedDummy,
  renderArticulatedEnemy,
  renderArticulatedMerchant,
} from './npcRigs';
import {
  getBiomeFloorAtlas,
  getBiomeWallAtlas,
  getEntitySprite,
  getWeaponSprite,
  hasRichSprite,
  preloadGameAssets,
  TILE_ATLAS_CELL,
  type TileAtlasBiome,
} from './sprites';
import {
  BiomeId,
  BossHudInfo,
  BossIntroInfo,
  EnemyEntity,
  EnemyType,
  EntityClass,
  FloatingText,
  GroundWeaponInspect,
  HazardZone,
  HubModalType,
  HudSnapshot,
  InteractPrompt,
  MetaProgress,
  MinimapRoom,
  Particle,
  PickupItem,
  Projectile,
  RoomDef,
  RunSummary,
  SlashArc,
  WeaponDef,
  WorldProp,
  type PickupType,
  type RoomType,
} from './types';
import { gameBus } from './events/gameBus';
import { weaponMechanics } from './weapons/mechanics';
import { SHRINES, SHRINE_BY_ID, type ShrineDef, type ShrineId } from './world/shrines';
import {
  AFFIX_BY_ID,
  REFORGE_PER_FORGE_VISIT,
  affixListScore,
  rerollAffix,
  reforgeGoldCost,
  reforgeKeepGoldCost,
  type AffixDef,
  type AffixEffect,
} from './weapons/affixes';
import {
  catProfile,
  catXpForLevel,
  resolveCatFormFromTags,
  type CatFormEffect,
  type CatFormId,
  type CatProfile,
} from './pet/catEvolution';
import type { StoryEventDef } from './story/events';
import type { BuildModifier } from './build/types';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenModal: (modal: Exclude<HubModalType, null>) => void;
  onRunEnd: (summary: RunSummary) => void;
  onTogglePause: () => void;
  onToggleMap: () => void;
  onMetaUpdate: (meta: MetaProgress) => void;
}

interface AfterImage {
  pose: KnightPoseInput;
  life: number;
  maxLife: number;
}

interface DashWake {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

interface LaserVisual {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

interface MuzzleFlash {
  x: number;
  y: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface ShellCasing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface ImpactFlash {
  x: number;
  y: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private meta: MetaProgress;

  private rafId: number = 0;
  private lastTime: number = 0;
  private hudTimer: number = 0;
  /* legacy single-flag replaced by pauseReasons stack (see isPaused) */
  private mode: 'TITLE_MENU' | 'HUB' | 'PLAYING' = 'TITLE_MENU';

  private floor!: GeneratedFloor;
  private floorIndex: number = 0;
  private enemies: EnemyEntity[] = [];
  private projectiles: Projectile[] = [];
  private hazards: HazardZone[] = [];
  /* ---- M5-B: ActFloorConfig.envModifier 真实机制（world/envModifiers）---- */
  /** 当前段的环境词条（null = 关闭 —— 卷一/段 1 永远为 null）。 */
  private envModifier: EnvModifierDef | null = null;
  /** 本段进入后的毫秒时钟（寒潮相位机的输入）。 */
  private envElapsedMs = 0;
  /** 本帧寒潮速度乘数（1 = 中性；只在 frost_chill 激活期 <1）。 */
  private envSurgeMult: number = 1;
  /** 冰雾粒子生成余数（acc ≥ 1 时吐粒）。 */
  private envMistAcc = 0;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private slashArcs: SlashArc[] = [];
  private afterImages: AfterImage[] = [];
  private dashWakes: DashWake[] = [];
  private dashGhostTimer = 0;
  private lasers: LaserVisual[] = [];
  private muzzleFlashes: MuzzleFlash[] = [];
  private casings: ShellCasing[] = [];
  private impactFlashes: ImpactFlash[] = [];
  private shockwaves: ShockwaveRing[] = [];

  private nextEntityId = 1;
  private nextProjId = 1;
  private nextHazardId = 1;
  private nextPickupId = 10000;

  private player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 11,
    facing: 1,
    aimAngle: 0,
    hp: 6,
    maxHp: 6,
    shield: 5,
    maxShield: 5,
    shieldRegenTimer: 0,
    shieldRegenAcc: 0,
    energy: 200,
    maxEnergy: 200,
    fireCooldown: 0,
    dashCooldown: 0,
    dashMaxCooldown: 1.45,
    dashTimer: 0,
    dashDx: 0,
    dashDy: 0,
    hasteTimer: 0,
    /** V1-D: active haste potency (branch A defaults; branch B overrides). */
    hasteSpeedMult: 1.38,
    hasteFireMult: 1.45,
    skillAnimTimer: 0,
    iFrames: 0,
    hitFlash: 0,
    recoil: 0,
    pumpTimer: 0,
    meleeSwingTimer: 0,
    meleeSwingDir: 1,
    /** perk_killing_rhythm: +fireRate window after a crit. */
    critFrenzyTimer: 0,
    /** relic_eclipse_idol phantoms lifetime. */
    phantomTimer: 0,
    walkPhase: 0,
    moveBlend: 0,
    prevStepSign: 1,
    animTime: 0,
    weapons: [] as WeaponDef[],
    activeWeaponIdx: 0,
  };

  private pet = {
    x: 0,
    y: 0,
    facing: 1,
    attackCd: 0,
    /** relic_clockwork_cat: homing shot cadence. */
    shotTimer: 3,
    animTime: 0,
    walkPhase: 0,
    moveBlend: 0,
    pounceTimer: 0,
  };

  private lockedTarget: { x: number; y: number; radius: number } | null = null;
  private hubGateCooldown = 0;

  /* ---- V1-Playtest-Fix: Boss 专属视觉层运行态（法阵/残影/预警/台词/转阶段脉冲） ---- */
  private bossFx = new Map<
    number,
    {
      trail: Array<{ x: number; y: number; life: number }>;
      trailTick: number;
      telegraph: BossTelegraphFx | null;
      quote: { text: string; until: number } | null;
      pulse: number;
    }
  >();

  /* ---- E2 campaign run state (act machine — docs/ACT30_ENGINEERING_PLAN §1) ---- */
  /** Act being run, or null in classic arena mode. */
  private campaignAct: number | null = null;
  private campaignSegment: 1 | 2 | 3 | null = null;
  /** Resolved act boss key (actMachine bossType → bundle mid boss). */
  private campaignBossKey: string | null = null;
  /** ActFloorConfig.enemiesPerWave for the current segment. */
  private campaignWaveRange: [number, number] = [5, 7];
  /** Room ids whose final wave includes an elite (eliteCount per segment). */
  private campaignEliteRooms = new Set<number>();
  private campaignActStartMs = 0;
  /** Per-boss catalog runtime (patternRunner) keyed by enemy id. */
  private bossPatterns = new Map<number, BossPatternRuntime>();
  private bossCatalogByKey = new Map<number, BossCatalogEntry>();

  /* -------- V1-D/V2-A modes: 誓约阶梯 + Boss Rush（vol1/vol2）-------- */
  /** 本局生效誓约等级（run 启动时由 effectiveOathLevel 落定，局中不热改）。 */
  private runOathLevel = 0;
  /** Boss Rush 连战状态（null = 非 rush 局；tier 记录结算档位）。 */
  private bossRush:
    | {
        tier: BossRushTierId;
        bossKeys: string[];
        index: number;
        startMs: number;
        supplyDone: boolean;
        /** V3-A: Act 30 终章试炼门开启的 rush —— 通关后接 Act 30 通关 + 尾声。 */
        finaleTrial?: boolean;
      }
    | null = null;
  /** Rush 通关奖金（finishRun 的 bonusGems 数据源；非 rush 局为 null）。 */
  private rushClearBonusGems: number | null = null;

  /* -------- V2-A: 可选隐藏 Boss（act14 霜镜裂隙 · 霜镜女妖白魇）-------- */
  /** 进行中的隐藏 Boss 战（null = 未进入；常规幕 Boss 与之互不干扰）。 */
  private hiddenBossFight: { act: number; bossKey: string; roomId: number } | null = null;

  /* -------- V1-A M3 wiring: shrines / forge / cat evolution -------- */
  /** Answered shrines this run (pray OR smash — no second visit). */
  private shrineAnswered = new Set<string>();
  /** Per-shrine blessing stacks (prayMaxStacks clamp). */
  private shrinePrayStacks = new Map<string, number>();
  /** Accumulated blessing modifiers folded into BuildManager ('shrine' bag). */
  private shrineMods: BuildModifier[] = [];
  /** shrine_echo `shield_per_rooms`: combat rooms cleared since last proc. */
  private shrineEchoRooms = 0;
  private shrineEchoCfg: { rooms: number; amount: number } | null = null;
  /** Reforge rerolls paid in the CURRENT forge visit (docs §5: 1 per visit). */
  private forgeRerollsUsed = 0;
  /** Carried weapons' affix ids (weaponId → slot order). */
  private weaponAffixes = new Map<string, string[]>();
  /** In-run coalball profile (catEvolution): xp/level/evolution/form. */
  private catRun = {
    level: 1,
    xp: 0,
    form: 'cat_base' as CatFormId,
    profile: catProfile('cat_base', 0, 1),
  };
  /** Cat form effect cooldowns / charges (thin engine-side state). */
  private catCritEnergyCd = 0;
  private catBubbleArmed = false;
  private catBubbleCd = 0;
  private catOverflowGuardArmed = false;
  /** affix_leech `energy_on_crit`: per-target cooldowns. */
  private affixCritEnergyCd = new Map<number, number>();

  /* -------- V1-B M3-C wiring: inventory / loot / daily challenge -------- */
  /** 寒霜附魔油剩余秒数（命中挂 chill）；0 = 未生效。 */
  private frostOilTimer = 0;
  /** 灰烬附魔油剩余秒数（命中挂 DoT）；0 = 未生效。 */
  private ashOilTimer = 0;
  /** 当前每日挑战（null = 普通局；仅竞技场 daily run 存在）。 */
  private dailyFactors: DailyFactorSet | null = null;
  /** 当前每日挑战的引擎规则参数（enemyCount / enemySpeed / …）。 */
  private dailyParams: DailyEngineParams = { ...NEUTRAL_DAILY_PARAMS };
  /** 本地每日挑战榜（localStorage store，30 天保留）。 */
  private dailyBoard = new LocalLeaderboardProvider(createWebLeaderboardStore());

  // Run stats
  private runCoins = 0;
  private runGems = 0;
  private runKills = 0;
  private runBossesSlain = 0;
  private runTime = 0;
  private runWeaponsUsed = new Set<string>();
  private runNewlyUnlocked: string[] = [];
  private runNewlyUnlockedBiomes: string[] = [];

  /** M2 build system runtime (relics/perks — docs/M2_BUILD_ARCHITECTURE_DRAFT.md §1). */
  readonly build = new BuildManager();
  /** Deferred build effects (echo_cast re-trigger), processed in update(). */
  private buildTimers: Array<{ t: number; fn: () => void }> = [];
  /** relic_winters_verdict: consecutive hits on chilled targets (per enemy). */
  private frostVerdictHits = new Map<number, number>();
  /** relic_plague_vial: poison amplification stacks (per enemy, max 5). */
  private poisonAmpStacks = new Map<number, number>();

  // Camera & Juice
  private camX = 0;
  private camY = 0;
  private shakeMag = 0;
  private hitstopTimer = 0;
  /** V1-A cutsceneFx white-flash timer (shared channel, decays while paused). */
  private screenFlashTimer = 0;
  private worldTime = 0;
  private bannerText: string | null = null;
  private bannerSubtext: string | null = null;
  private bannerTimer = 0;
  private bossIntro: BossIntroInfo | null = null;
  private bossIntroTimer = 0;

  // Input state
  private heldKeys = new Set<string>();
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseDown = false;
  // V1-E: gamepad bridge state (twin-stick mapping onto keyboard/mouse pathways)
  private padFire = false;
  private padAimAngle: number | null = null;
  private padPrevButtons = new Set<number>();
  private padMoveKeys = new Set<string>();
  private zoom = 1.85;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundWheel: (e: WheelEvent) => void;
  private boundBlur: () => void;
  private boundResize: () => void;

  constructor(canvas: HTMLCanvasElement, meta: MetaProgress, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d')!;
    this.meta = meta;
    this.callbacks = callbacks;

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
    this.boundBlur = this.handleBlur.bind(this);
    this.boundResize = this.handleResize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    this.canvas.addEventListener('mousemove', this.boundMouseMove);
    this.canvas.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    this.canvas.addEventListener('wheel', this.boundWheel, { passive: true });
    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('resize', this.boundResize);

    preloadGameAssets();
    this.handleResize();
    this.loadHub('TITLE_MENU');
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
    audio.setMusicTrack('none');
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.canvas.removeEventListener('mousemove', this.boundMouseMove);
    this.canvas.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.canvas.removeEventListener('wheel', this.boundWheel);
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('resize', this.boundResize);
  }

  public updateMeta(meta: MetaProgress) {
    const heroChanged = meta.selectedHero !== this.meta.selectedHero;
    this.meta = meta;
    const stats = this.runStats(); // M2: keep relic/perk bonuses across story meta commits
    const hpDiff = stats.maxHp - this.player.maxHp;
    const shDiff = stats.maxShield - this.player.maxShield;
    const enDiff = stats.maxEnergy - this.player.maxEnergy;
    this.player.maxHp = stats.maxHp;
    this.player.maxShield = stats.maxShield;
    this.player.maxEnergy = stats.maxEnergy;
    this.player.dashMaxCooldown = stats.dashCooldown;

    if (this.mode === 'HUB' || this.mode === 'TITLE_MENU') {
      this.player.hp = this.player.maxHp;
      this.player.shield = this.player.maxShield;
      this.player.energy = this.player.maxEnergy;
      this.player.dashCooldown = 0;
      this.player.hasteTimer = 0;
      this.player.hasteSpeedMult = 1.38;
      this.player.hasteFireMult = 1.45;
      const starter = WEAPON_MAP[meta.equippedStarter] || WEAPON_MAP.rusty_revolver;
      const heroSec = WEAPON_MAP[stats.hero.secondaryWeaponId] || WEAPON_MAP.butchers_knife;
      const secondary =
        heroSec.id === starter.id
          ? starter.id === 'butchers_knife'
            ? WEAPON_MAP.rusty_revolver
            : WEAPON_MAP.butchers_knife
          : heroSec;
      this.player.weapons = [starter, secondary];
      this.player.activeWeaponIdx = 0;
      if (heroChanged && this.mode === 'HUB') {
        this.spawnShockwave(this.player.x, this.player.y, 44, stats.hero.accentColor, 0.32, 3);
        this.spawnBurst(this.player.x, this.player.y, stats.hero.accentColor, 18, 120);
        this.addFloatingText(this.player.x, this.player.y - 28, `${stats.hero.name.toUpperCase()}`, stats.hero.accentColor, 1.05);
      }
    } else {
      if (hpDiff > 0) this.player.hp += hpDiff;
      if (shDiff > 0) this.player.shield += shDiff;
      if (enDiff > 0) this.player.energy += enDiff;
    }
    this.emitHud();
  }

  /** Named pause stack (M1): 'story' | 'modal' | 'map' | 'pause' … — prevents
   *  StoryOverlay / FloorMap / HubModal / PauseModal from clobbering each other. */
  private pauseReasons = new Set<string>();

  public get isPaused(): boolean {
    return this.pauseReasons.size > 0;
  }

  private applyPauseState(): void {
    const paused = this.pauseReasons.size > 0;
    audio.setPaused(paused);
    if (paused) {
      this.heldKeys.clear();
      this.mouseDown = false;
      this.padFire = false;
    }
  }

  /** Suspend simulation for a named reason (idempotent per reason). */
  public pushPause(reason: string): void {
    this.pauseReasons.add(reason);
    this.applyPauseState();
  }

  /** Resume simulation once the named reason is gone. */
  public popPause(reason: string): void {
    this.pauseReasons.delete(reason);
    this.applyPauseState();
  }

  /** Clear transient pauses but keep 'story' (run restart / hub transitions). */
  private clearTransientPauses(): void {
    for (const r of this.pauseReasons) {
      if (r !== 'story') this.pauseReasons.delete(r);
    }
    this.applyPauseState();
  }

  /** Back-compat boolean API (pause modal). Reason: 'modal'. */
  public setPaused(p: boolean) {
    if (p) this.pushPause('modal');
    else this.popPause('modal');
  }

  /* ---------------- V1-Live-Stage: 实机演剧舞台（仅卷一 cinematic / boss_entrance） ----------------
   *
   * 舞台激活（stageBeat 且仅由 'cutscene' 暂停）时 update() 仍不跑 —— 玩家移动/
   * 射击、敌人 AI/碰撞伤害 100% 冻结（绝对无伤）；但 loop 每帧驱动 stageTick：
   * worldTime 继续（火把火焰/骨骼待机帧/符文圈活着）、粒子继续飘（天气/环境）、
   * 演剧镜头缩放与焦点运镜平滑插值、说话 NPC/Boss 循环对话手势骨骼帧、煤球轻跳、
   * 双方自动对视朝向、说话者头顶像素演出气泡、Boss 登场 windup 蓄力 + 脚下符文
   * 冲击波粒子。过场结束 stageBeat=null，黑边收起（CutsceneOverlay）+ 镜头顺滑回弹。
   */
  private stageBeat: StageBeatInfo | null = null;
  /** 当前演剧缩放因子（1.0 = 静止；getActiveZoom 最终乘上它）。 */
  private stageZoom = 1.0;
  /** 煤球轻跳基准 y（舞台结束回弹还原用）。 */
  private stagePetBaseY: number | null = null;
  /** 说话者头顶演出气泡运行态。 */
  private stageEmote: (StageEmote & { x: number; y: number; age: number }) | null = null;
  /** 当前舞台焦点点（renderDynamicLightmap 的演剧追光用）。 */
  private stageFocusPt: { x: number; y: number } | null = null;
  /** Boss 登场符文冲击波发射计时器（秒）。 */
  private stageRuneTimer = 0;
  /** NPC/Boss 对话手势循环相位（attackAnim 锯齿驱动）。 */
  private stageGesturePhase = 0;

  /**
   * App 随 CutsceneState 变化同步（每拍推进都会带最新 speakerId/effect）。
   * info=null（过场结束/换到非卷一演出）→ 黑边收起 + 镜头回弹 1.0×。
   */
  public setCutsceneStageBeat(info: StageBeatInfo | null): void {
    const prev = this.stageBeat;
    const wasActive = Boolean(prev?.active);
    const isActive = Boolean(info?.active);
    this.stageBeat = info;
    if (isActive && !wasActive) {
      // 舞台开演：拍平运行态，煤球基准位记下，Boss 登场立刻进入蓄力 + 首轮符文波。
      this.stageEmote = null;
      this.stageGesturePhase = 0;
      this.stagePetBaseY = this.pet.y;
      this.stageRuneTimer = 0;
      if (info?.presentation === 'boss_entrance') {
        const boss = this.enemies.find((e) => e.isBoss && e.entityClass !== 'npc');
        if (boss) {
          boss.state = 'windup';
          boss.stateTimer = 0.36; // 风位帧：held mid-windup 蓄力架势
          this.emitStageRuneWave(boss.x, boss.y);
        }
      }
    } else if (isActive && prev) {
      // 同场换拍：换说话者才重置气泡与手势相位（同拍推进不清零）。
      if (prev.speakerId !== info?.speakerId || prev.effect !== info?.effect) {
        this.stageEmote = null;
        this.stageGesturePhase = 0;
      }
    }
    if (!isActive && wasActive) {
      // 收演：还原被舞台借用的运行态（Boss AI resume 后会接管 state；煤球回地面）。
      const boss = this.enemies.find((e) => e.isBoss && e.entityClass !== 'npc');
      if (boss && boss.state === 'windup' && boss.stateTimer === 0.36) {
        boss.state = 'idle';
        boss.stateTimer = 0;
      }
      if (this.stagePetBaseY !== null) {
        this.pet.y = this.stagePetBaseY;
        this.stagePetBaseY = null;
      }
      this.stageEmote = null;
      // stageZoom 留在当前值：loop 里的 stageTick 会继续把它指数回弹到 1.0。
    }
  }

  /** 舞台安全锁：仅由 'cutscene' 暂停（无 modal/pause/inventory/story 叠加）。 */
  private isStageOnlyPaused(): boolean {
    return this.pauseReasons.size === 1 && this.pauseReasons.has('cutscene');
  }

  /** 当前 Boss 焦点演员（排除 story npc 与未孵化实体）。 */
  private stageBossActor(): EnemyEntity | null {
    return this.enemies.find((e) => e.isBoss && e.entityClass !== 'npc' && e.state !== 'spawning') ?? null;
  }

  /** 舞台脚下符文冲击波：一圈金/青铜符文粒子从 Boss 脚底向外扩散。 */
  private emitStageRuneWave(x: number, y: number): void {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      this.particles.push({
        x: x + Math.cos(ang) * 10,
        y: y + 8 + Math.sin(ang) * 5,
        vx: Math.cos(ang) * 46,
        vy: Math.sin(ang) * 20,
        size: Math.random() < 0.5 ? 2.4 : 1.6,
        color: Math.random() < 0.55 ? '#f59e0b' : '#c99762',
        life: 0.85,
        maxLife: 0.85,
        fade: true,
      });
    }
  }

  /** 每帧舞台驱动（loop 调用，update 之外 —— 暂停期也运转）。 */
  private stageTick(dt: number): void {
    const staging = Boolean(this.stageBeat?.active) && this.isStageOnlyPaused();

    // 镜头缩放：演出中逼近演出目标，收演后指数回弹 1.0（两条路都平滑）。
    const targetZoom = staging && this.stageBeat
      ? resolveStageZoomTarget(this.stageBeat.presentation, !this.screenShakeEnabled())
      : 1.0;
    this.stageZoom = stepStageCamera(this.stageZoom, targetZoom, dt);
    if (!staging && this.stageZoom === 1.0 && !this.stageBeat) return;

    if (!staging || !this.stageBeat) return;

    // —— 以下仅在「舞台激活 + 仅 cutscene 暂停」时运行（纯演出，零战斗语义）——
    this.worldTime += dt; // 火把火焰 / 骨骼待机帧 / 符文圈 / 商贩闲继续呼吸
    this.updateParticles(dt); // 天气与环境粒子继续飘

    const beat = this.stageBeat;
    const anchors = this.stageAnchors();
    const prefer = beat.presentation === 'boss_entrance' ? ('boss' as const) : ('npc' as const);
    const focus = resolveStageFocus(beat.speakerId, anchors, { prefer });

    // 运镜：焦点平滑推近（zoom 由 stageZoom 在 getActiveZoom 生效）。
    this.camX = stepStageCamera(this.camX, focus.x, dt);
    this.camY = stepStageCamera(this.camY, focus.y - 12, dt);

    // 双方自动对视：玩家 ↔ 对面演员（narrator 也对视，戏感在）。
    const opposing = anchors.find((a) => a.kind === 'npc' || a.kind === 'boss');
    if (opposing) {
      this.player.facing = computeFacingDir(this.player.x, opposing.x);
      const actor = this.enemies.find(
        (e) =>
          e.state !== 'spawning' &&
          ((opposing.kind === 'boss' && e.isBoss && e.entityClass !== 'npc') ||
            (opposing.kind === 'npc' && e.entityClass === 'npc' && e.npcId === opposing.id)),
      );
      if (actor) actor.facing = computeFacingDir(actor.x, this.player.x);
    }

    // 说话者骨骼动作：NPC/Boss 循环对话手势（attackAnim 锯齿 → windup/attack clip），
    // 煤球轻跳（y 正弦弹跳，收演还原）；玩家保持待机呼吸（克制）。
    this.stageGesturePhase += dt;
    const speakerEntity = this.stageSpeakerEntity(focus);
    if (speakerEntity) {
      this.stageGesturePhase %= 1.1;
      speakerEntity.attackAnim = 1 - this.stageGesturePhase / 1.1; // 1→0 锯齿循环手势
    }
    if (beat.speakerId === 'soot' && this.stagePetBaseY !== null) {
      this.pet.y = this.stagePetBaseY - Math.abs(Math.sin(this.worldTime * 5.2)) * 6;
    }

    // Boss 登场持续符文冲击波（登场演出期间周期发射）。
    if (beat.presentation === 'boss_entrance') {
      const boss = this.stageBossActor();
      this.stageRuneTimer -= dt;
      if (boss) {
        if (this.stageRuneTimer <= 0) {
          this.emitStageRuneWave(boss.x, boss.y);
          this.stageRuneTimer = 0.62;
        }
        if (boss.state !== 'windup') {
          boss.state = 'windup';
          boss.stateTimer = 0.36;
        }
      }
    }

    // 头顶演出气泡：换拍由 setCutsceneStageBeat 重置；这里只推进年齡与跟随锚点。
    const emote = resolveActorEmote({ speakerId: beat.speakerId, effect: beat.effect });
    if (emote) {
      if (!this.stageEmote || this.stageEmote.kind !== emote.kind) {
        this.stageEmote = { ...emote, x: focus.x, y: focus.y, age: 0 };
      }
      this.stageEmote.x = focus.x;
      this.stageEmote.y = focus.y;
      this.stageEmote.age += dt;
    } else {
      this.stageEmote = null;
    }

    // 追光点随焦点演员走（renderDynamicLightmap 每帧读取）。
    this.stageFocusPt = { x: focus.x, y: focus.y };
  }

  /** 当前房在场演员表（纯数据，喂给 resolveStageFocus）。 */
  private stageAnchors(): StageAnchor[] {
    const anchors: StageAnchor[] = [{ id: 'ash', x: this.player.x, y: this.player.y, kind: 'player' }];
    anchors.push({ id: 'soot', x: this.pet.x, y: this.pet.y, kind: 'pet' });
    for (const e of this.enemies) {
      if (e.state === 'spawning') continue;
      if (e.entityClass === 'npc' && e.npcId) {
        anchors.push({ id: e.npcId, x: e.x, y: e.y, kind: 'npc' });
      } else if (e.isBoss && e.entityClass !== 'npc') {
        anchors.push({ id: e.catalogKey ?? e.type, x: e.x, y: e.y, kind: 'boss' });
      }
    }
    return anchors;
  }

  /** 焦点演员实体（NPC/Boss 骨骼手势的施加对象；player/pet 返回 null）。 */
  private stageSpeakerEntity(focus: { kind: string; anchorId: string | null }): EnemyEntity | null {
    if (!focus.anchorId || (focus.kind !== 'npc' && focus.kind !== 'boss')) return null;
    return (
      this.enemies.find(
        (e) =>
          e.state !== 'spawning' &&
          ((focus.kind === 'npc' && e.entityClass === 'npc' && e.npcId === focus.anchorId) ||
            (focus.kind === 'boss' && e.isBoss && e.entityClass !== 'npc' && (e.catalogKey ?? e.type) === focus.anchorId)),
      ) ?? null
    );
  }

  /** 说话者头顶紧凑像素演出气泡（世界空间，emissive 层）。 */
  private renderStageEmote(ctx: CanvasRenderingContext2D): void {
    const emote = this.stageEmote;
    if (!emote) return;
    // 1.7s 显 / 0.9s 隐循环 + 0.14s 弹入，克制不抢戏。
    const cycle = emote.age % 2.6;
    if (cycle > 1.7) return;
    const pop = cycle < 0.14 ? 0.6 + (cycle / 0.14) * 0.4 : 1;
    const px = Math.round(emote.x);
    const py = Math.round(emote.y - 26 - (cycle < 0.14 ? (1 - cycle / 0.14) * 4 : 0));
    const w = emote.glyph ? 20 : 14;
    const h = 14;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(pop, pop);
    ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
    ctx.strokeStyle = '#c99762';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h, w, h, 3);
    ctx.fill();
    ctx.stroke();
    // 气泡尾巴
    ctx.fillStyle = '#c99762';
    ctx.fillRect(-2, 0, 4, 3);
    if (emote.glyph) {
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#090a0f';
      ctx.strokeText(emote.glyph, 0, -h / 2 + 1);
      ctx.fillStyle = emote.kind === 'battle' ? '#fde047' : emote.kind === 'cat' ? '#f9a8d4' : '#f59e0b';
      ctx.fillText(emote.glyph, 0, -h / 2 + 1);
    } else {
      // talk：三枚呼吸点（纯气泡，无字素）
      const blink = 0.55 + Math.sin(this.worldTime * 6) * 0.35;
      ctx.fillStyle = `rgba(226, 201, 160, ${blink})`;
      for (let i = -1; i <= 1; i++) ctx.fillRect(i * 4 - 1, -h / 2 - 1, 2, 2);
    }
    ctx.restore();
  }

  public toggleAutoAim() {
    const next = !this.meta.autoAim;
    const updated: MetaProgress = { ...this.meta, autoAim: next };
    this.meta = updated;
    this.callbacks.onMetaUpdate(updated);
    audio.uiClick();
    if (this.mode !== 'TITLE_MENU') {
      this.addFloatingText(
        this.player.x,
        this.player.y - 26,
        next ? 'AUTO-AIM ON' : 'MANUAL AIM',
        next ? '#38bdf8' : '#fde047',
        0.95
      );
    }
    this.emitHud();
  }

  public enterTitleMenu() {
    this.pauseReasons.clear();
    this.applyPauseState();
    // V1-hotfix（试玩 P0）：标题/圣所是硬边界 —— 残留战役接线绝不许漏进
    // 之后开的普通地牢局（否则出口门会误判成「通关回圣所」）。
    this.campaignAct = null;
    this.campaignSegment = null;
    this.campaignBossKey = null;
    this.hiddenBossFight = null;
    audio.setMusicTrack('sanctuary');
    this.loadHub('TITLE_MENU');
  }

  public enterHub() {
    audio.unlock();
    this.clearTransientPauses();
    // V1-hotfix（试玩 P0）：同上 —— 回圣所即清战役接线。
    this.campaignAct = null;
    this.campaignSegment = null;
    this.campaignBossKey = null;
    this.hiddenBossFight = null;
    audio.setMusicTrack('sanctuary');
    gameBus.emit('hub:entered', null);
    this.loadHub('HUB');
  }

  public startNewRun(startFloorIndex: number = 0, startingCoins: number = 0) {
    audio.unlock();
    this.clearTransientPauses();
    this.mode = 'PLAYING';
    // V1-hotfix（试玩 P0）：每一次开新局（含圣所门直进地牢）都发 run:started，
    // 让 App 无条件同步 PLAYING 屏 —— 此前圣所门直进不切屏，暂停恢复后
    // 会掉回 HUB。
    gameBus.emit('run:started', { mode: 'dungeon' });
    this.floorIndex = startFloorIndex;
    this.resetRunWiringState();
    // V1-D: oath level locks in at run start (unlocked post-vol-1 only).
    this.runOathLevel = effectiveOathLevel(this.meta);
    // V1-B: fold the equipped armor/accessories into the run bag
    // (BUILD_CAPS clamping + segment snapshots apply automatically).
    this.build.setRunModifiers('equipment', activeEquipmentModifiers(this.inventoryState()));
    this.runCoins = startingCoins;
    this.runGems = 0;
    this.runKills = 0;
    this.runBossesSlain = 0;
    this.runTime = 0;
    this.runDamageBuffMult = 1;
    this.runNewlyUnlocked = [];
    this.runNewlyUnlockedBiomes = [];
    this.bossIntro = null;
    this.bossIntroTimer = 0;

    const stats = this.runStats();
    const starter = WEAPON_MAP[this.meta.equippedStarter] || WEAPON_MAP.rusty_revolver;
    const heroSec = WEAPON_MAP[stats.hero.secondaryWeaponId] || WEAPON_MAP.butchers_knife;
    const secondary =
      heroSec.id === starter.id
        ? starter.id === 'butchers_knife'
          ? WEAPON_MAP.rusty_revolver
          : WEAPON_MAP.butchers_knife
        : heroSec;

    this.player.hp = stats.maxHp;
    this.player.maxHp = stats.maxHp;
    this.player.shield = stats.maxShield;
    this.player.maxShield = stats.maxShield;
    this.player.energy = stats.maxEnergy;
    this.player.maxEnergy = stats.maxEnergy;
    this.player.dashCooldown = 0;
    this.player.dashMaxCooldown = stats.dashCooldown;
    this.player.hasteTimer = 0;
    this.player.hasteSpeedMult = 1.38;
    this.player.hasteFireMult = 1.45;
    this.player.skillAnimTimer = 0;
    this.player.iFrames = 0;
    this.player.critFrenzyTimer = 0;
    this.player.phantomTimer = 0;
    this.player.weapons = [starter, secondary];
    this.player.activeWeaponIdx = 0;
    this.pet.shotTimer = 3;

    this.runWeaponsUsed = new Set([starter.name]);

    const updatedMeta: MetaProgress = {
      ...this.meta,
      totalRuns: this.meta.totalRuns + 1,
    };
    this.meta = updatedMeta;
    this.callbacks.onMetaUpdate(updatedMeta);

    audio.setMusicTrack('dungeon');
    this.loadDungeonFloor(startFloorIndex);
  }

  /* ------------------- E2 campaign act runner (Act01 loop) ------------------ */

  /** True while a campaign act is being run (portal/room flow branches). */
  public get isCampaignRun(): boolean {
    return this.campaignAct !== null;
  }

  /** Current campaign act (null outside campaign runs). App reads it for cutscene triggers. */
  public get currentCampaignAct(): number | null {
    return this.campaignAct;
  }

  /** V1-Mystery-Board: active campaign segment (1–3), null outside campaign runs. Read-only. */
  public get currentCampaignSegment(): 1 | 2 | 3 | null {
    return this.campaignSegment;
  }

  /**
   * Enter a campaign act (App: Continue Campaign / Act Select). Applies
   * heritage relics to the run build, resets run counters, emits
   * `campaign:act_entered` (BuildManager re-arms perk nodes; App plays the
   * intro cutscene), then loads segment 1 (3 segments × ActFloorConfig).
   */
  public startCampaignAct(act: number, heritageRelics: string[] = []): boolean {
    const cfg = actConfig(act);
    if (!cfg) return false;
    const relics = normalizeHeritageRelics(heritageRelics, act);

    audio.unlock();
    this.clearTransientPauses();
    this.mode = 'PLAYING';
    // V1-hotfix（试玩 P0）：必须先清残留接线、再武装新战役 ——
    // resetRunWiringState 会清 campaignAct 等，放在赋值之后就
    // 会把刚启动的战役误清成 null（出口门随即误走普通地牢路径）。
    this.resetRunWiringState();
    this.campaignAct = act;
    this.campaignBossKey = actBossKey(act) ?? ACT_BUNDLES_BY_ACT[act]?.boss?.id ?? null;
    // V1-D: oath level locks in at run start (unlocked post-vol-1 only).
    this.runOathLevel = effectiveOathLevel(this.meta);
    this.runCoins = 0;
    this.runGems = 0;
    this.runKills = 0;
    this.runBossesSlain = 0;
    this.runTime = 0;
    this.runDamageBuffMult = 1;
    this.runNewlyUnlocked = [];
    this.runNewlyUnlockedBiomes = [];
    this.bossIntro = null;
    this.bossIntroTimer = 0;
    this.campaignActStartMs = performance.now();

    const stats = this.runStats();
    const starter = WEAPON_MAP[this.meta.equippedStarter] || WEAPON_MAP.rusty_revolver;
    const heroSec = WEAPON_MAP[stats.hero.secondaryWeaponId] || WEAPON_MAP.butchers_knife;
    const secondary =
      heroSec.id === starter.id
        ? starter.id === 'butchers_knife'
          ? WEAPON_MAP.rusty_revolver
          : WEAPON_MAP.butchers_knife
        : heroSec;
    this.player.hp = stats.maxHp;
    this.player.maxHp = stats.maxHp;
    this.player.shield = stats.maxShield;
    this.player.maxShield = stats.maxShield;
    this.player.energy = stats.maxEnergy;
    this.player.maxEnergy = stats.maxEnergy;
    this.player.dashCooldown = 0;
    this.player.dashMaxCooldown = stats.dashCooldown;
    this.player.hasteTimer = 0;
    this.player.hasteSpeedMult = 1.38;
    this.player.hasteFireMult = 1.45;
    this.player.skillAnimTimer = 0;
    this.player.iFrames = 0;
    this.player.critFrenzyTimer = 0;
    this.player.phantomTimer = 0;
    this.player.weapons = [starter, secondary];
    this.player.activeWeaponIdx = 0;
    this.pet.shotTimer = 3;
    this.runWeaponsUsed = new Set([starter.name]);

    // Fresh act run build; heritage relics carry over between acts (v4).
    this.build.newRun();
    this.build.enterCampaignAct(act);
    for (const id of relics) this.build.addRelic(id);
    // V1-B: equipped armor/accessories + set bonuses ride the 'equipment' bag.
    this.build.setRunModifiers('equipment', activeEquipmentModifiers(this.inventoryState()));
    this.applyBuildStats();

    const updatedMeta: MetaProgress = { ...this.meta, currentAct: act, heritageRelics: relics };
    this.meta = updatedMeta;
    this.callbacks.onMetaUpdate(updatedMeta);

    gameBus.emit('campaign:act_entered', { act });
    this.loadCampaignSegment(1);
    return true;
  }

  /**
   * Load one act segment: ActFloorConfig-driven floor (7–9 rooms, waves 2–3,
   * segment 3 ends in the act-boss room). Marks the lossless build snapshot
   * (E1-b) and emits `campaign:segment_entered`.
   */
  private loadCampaignSegment(segment: 1 | 2 | 3): void {
    const act = this.campaignAct!;
    const actCfg = actConfig(act)!;
    const segCfg = actFloorConfigs(act).find((s) => s.segment === segment)!;
    const bundle = ACT_BUNDLES_BY_ACT[act];
    const catalog = bossEntry(this.campaignBossKey);
    // V3-A: localized display name for the floor banner / stage label — the
    // canonical ENGLISH catalog name stays the bossesDefeated registry key.
    const bossName = this.campaignBossKey
      ? bossDisplayText(this.campaignBossKey, getLanguage() === 'zh' ? 'zh' : 'en', catalog?.name ?? this.campaignBossKey)
      : this.campaignBossKey ?? '';

    this.floor = generateCampaignFloor(
      act,
      segment,
      {
        volume: actCfg.volume,
        title: { zh: actCfg.title.zh, en: actCfg.title.en },
        rooms: segCfg.rooms,
        waves: segCfg.waves,
        bossKey: this.campaignBossKey ?? undefined,
        bossName,
        bossSubtitle: catalog?.subtitle ?? '',
      },
      act,
    );
    this.campaignSegment = segment;
    this.campaignWaveRange = segCfg.enemiesPerWave;
    this.clearDynamicEntities();

    // M5-B: 环境词条按段落地（卷一 flag=false → null，零既有行为改动）。
    this.envModifier = resolveEnvModifier(actCfg.volume, segment, segCfg.envModifier);
    this.envElapsedMs = 0;
    this.envSurgeMult = 1;
    this.envMistAcc = 0;
    if (this.envModifier?.kind === 'ember_ground') this.spawnEmberZones();

    this.bossIntro = null;
    this.bossIntroTimer = 0;
    // V2-A: 每段重置隐藏 Boss 战（重试重生成段时，裂隙门随之重建）。
    this.hiddenBossFight = null;
    audio.setMusicTrack('dungeon');

    // Elite rooms: up to eliteCount combat rooms per segment (deepest first).
    this.campaignEliteRooms.clear();
    if (segCfg.eliteCount > 0) {
      const combatRooms = this.floor.rooms
        .filter((r) => r.type === 'combat')
        .sort((a, b) => b.gx + b.gy - (a.gx + a.gy));
      for (const r of combatRooms.slice(0, segCfg.eliteCount)) this.campaignEliteRooms.add(r.id);
    }

    this.player.x = this.floor.spawnX;
    this.player.y = this.floor.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.moveBlend = 0;
    this.player.recoil = 0;
    this.player.pumpTimer = 0;
    this.player.meleeSwingTimer = 0;
    this.player.shield = this.player.maxShield;
    this.pet.x = this.player.x - 24;
    this.pet.y = this.player.y + 8;
    this.camX = this.player.x;
    this.camY = this.player.y;

    // E1-b segment snapshot: lossless build restore for same-act death retry
    this.build.markSegmentSnapshot(act, segment);

    // E2 story npc: acts with a registered npc spawn it in the segment-1
    // start room, a clear step away from the spawn point (bubble '…'/'!',
    // [E] → 'cutscene:npc_interact'; App wires that to the CutsceneDirector).
    if (segment === 1) {
      const npcId = `npc_act${String(act).padStart(2, '0')}_`;
      const registered = Object.keys(NPC_REGISTRY).find((id) => id.startsWith(npcId));
      if (registered) {
        // V1-C: offset 基准点不变（+118/+30，远高出生点），但逐段回退探测
        // 墙体——起始房窄时往出生点方向收，最低不低于 60 世界单位（仍不贴脸）。
        let ox = 118;
        let oy = 30;
        while (ox > 60 && this.isSolidTileAt(this.floor.spawnX + ox, this.floor.spawnY + oy)) {
          ox -= 12;
          oy = Math.max(8, oy - 4);
        }
        this.spawnNpc(registered, this.floor.spawnX + ox, this.floor.spawnY + oy);
      }
    }

    // V2-A: 可选隐藏门（Act 14 段 3「霜镜裂隙」）——段 3 额外生成一扇
    // 隐藏传送门：[E] 进入隐藏 Boss 战（额外遗物/魂晶），无视则直打常规幕 Boss
    //（可跳过、零强制，hiddenBossKey 来自 actMachine）。宿主房优先取段内
    // 事件房（act14 仅 ev01/ev02 → 段 3 无事件房，回落到最深的战斗房）。
    const hiddenKey = hiddenBossKey(act);
    if (segment === 3 && hiddenKey) {
      // V3-A: Act 27 回声之间的门按 authored 剧情门禁（crimsonPact 且碎片 ≥4）——
      // 未满足时不生成裂隙门（跳过路径零阻塞主线）；Act 14/24 门无条件开启。
      if (hiddenRiftOpen(act, this.meta)) {
        const evId = bundle?.events[bundle.events.length - 1]?.id;
        const hostRoom =
          (typeof evId === 'string'
            ? this.floor.rooms.find((r) => r.eventId === evId)
            : undefined) ??
          this.floor.rooms
            .filter((r) => r.type === 'combat')
            .sort((a, b) => b.gx + b.gy - (a.gx + a.gy))[0];
        if (hostRoom) {
          // V3-A: 裂隙门名随幕变化（14 霜镜裂隙 · 24 守誓者之门 · 27 回声之门）。
          const riftLabels: Record<string, { zh: string; en: string }> = {
            boss_pale_mirror: { zh: '霜镜裂隙', en: 'FROST MIRROR RIFT' },
            boss_oathbroken: { zh: '守誓者之门', en: 'OATHBREAKER DOOR' },
            boss_abyss_echo: { zh: '回声之门', en: 'HALL OF ECHOES DOOR' },
          };
          const rift = riftLabels[hiddenKey] ?? { zh: '霜镜裂隙', en: 'FROST MIRROR RIFT' };
          this.floor.props.push({
            id: this.nextEntityId++ + 70000,
            type: 'portal_hidden',
            x: (hostRoom.tx + hostRoom.tw / 2) * TILE_SIZE,
            y: (hostRoom.ty + hostRoom.th / 2) * TILE_SIZE + 46,
            w: 44,
            h: 44,
            hp: 9999,
            maxHp: 9999,
            solid: false,
            destructible: false,
            hitFlash: 0,
            label: getLanguage() === 'zh' ? rift.zh : rift.en,
            interactAction: 'enter_hidden_boss',
            roomId: hostRoom.id,
          });
        }
      }
    }

    // V3-A: Act 30 终章试炼 —— 段 3 无幕 Boss，最深房（出口门所在房）立起
    // 「终章试炼」门：[E] 开启卷三终极 Boss Rush（通关 Act 29 解锁）。通关
    // rush 即通关 Act 30（advanceBossRush → completeCampaignAct → 尾声）。
    if (act === 30 && segment === 3) {
      const trialRoom =
        this.floor.rooms.find((r) => r.type === 'portal') ??
        [...this.floor.rooms]
          .filter((r) => r.type === 'combat')
          .sort((a, b) => b.gx + b.gy - (a.gx + a.gy))[0];
      if (trialRoom) {
        this.floor.props.push({
          id: this.nextEntityId++ + 70000,
          type: 'portal_hub',
          x: (trialRoom.tx + trialRoom.tw / 2) * TILE_SIZE,
          y: (trialRoom.ty + trialRoom.th / 2) * TILE_SIZE + 52,
          w: 96,
          h: 44,
          hp: 9999,
          maxHp: 9999,
          solid: false,
          destructible: false,
          hitFlash: 0,
          label: getLanguage() === 'zh' ? '终章试炼' : 'FINAL TRIAL',
          interactAction: 'start_boss_rush_vol3',
          roomId: trialRoom.id,
        });
      }
    }

    gameBus.emit('campaign:segment_entered', { act, segment });

    // V1-Codex: vol-1 acts tag the segment banner with the act's dungeon-style
    // name (world/vol1DungeonThemes) — e.g. "1/3 · 雨夜青石墓廊".
    const vol1Theme = act >= 1 && act <= 10 ? getVol1DungeonTheme(act) : undefined;
    const segSubtext = vol1Theme
      ? `${segment}/3 · ${getLanguage() === 'zh' ? vol1Theme.titleZh : vol1Theme.titleEn}`
      : `${segment}/3`;
    this.showBanner(
      `ACT ${act} · ${getLanguage() === 'zh' ? actCfg.title.zh : actCfg.title.en}`,
      segSubtext,
      2.5,
    );
    this.emitHud();
  }

  /**
   * Same-act death → segment-level retry (docs v2.2): restore the lossless
   * build captured at segment start, refill vitals, regenerate the segment.
   */
  private retryCampaignSegment(): void {
    const act = this.campaignAct!;
    const segment = this.campaignSegment ?? 1;
    this.build.restoreSegmentSnapshot(act, segment);
    this.player.hp = this.player.maxHp;
    this.player.shield = this.player.maxShield;
    this.player.energy = this.player.maxEnergy;
    this.player.iFrames = 1.2;
    this.loadCampaignSegment(segment);
  }

  /** Segment-3 boss-room portal: act clear → meta v4 advance → Sanctuary. */
  private completeCampaignAct(): void {
    const act = this.campaignAct!;
    const elapsed = Math.max(1, Math.round((performance.now() - this.campaignActStartMs) / 1000));
    const prevBest = this.meta.actBestSeconds[act];
    const actBestSeconds: Record<number, number> = {
      ...this.meta.actBestSeconds,
      [act]: prevBest === undefined ? elapsed : Math.min(prevBest, elapsed),
    };

    const advanced = advanceAct({
      currentAct: act,
      clearedActs: this.meta.clearedActs,
      maxUnlockedAct: this.meta.maxUnlockedAct,
      heritageRelics: this.meta.heritageRelics,
    });

    const actClearGems = 40 + act * 6;
    const updatedMeta: MetaProgress = {
      ...this.meta,
      soulGems: this.meta.soulGems + this.runGems + actClearGems,
      currentAct: advanced.currentAct,
      clearedActs: advanced.clearedActs,
      maxUnlockedAct: advanced.maxUnlockedAct,
      heritageRelics: advanced.heritageRelics,
      actBestSeconds,
    };
    this.meta = updatedMeta;
    this.callbacks.onMetaUpdate(updatedMeta);

    this.campaignAct = null;
    this.campaignSegment = null;
    this.campaignBossKey = null;
    this.hiddenBossFight = null;
    // V2-A: hub interlude trigger (CutsceneDirector once-gates via seenScripts —
    // vol-1 acts 03/09 already chain off their outros, 13/19 fire here).
    gameBus.emit('campaign:hub_interlude', { act });
    this.enterHub();
  }

  public swapWeapon(index?: number) {
    if (this.player.weapons.length < 2) return;
    if (typeof index === 'number') {
      if (index >= 0 && index < this.player.weapons.length) {
        this.player.activeWeaponIdx = index;
      }
    } else {
      this.player.activeWeaponIdx = (this.player.activeWeaponIdx + 1) % this.player.weapons.length;
    }
    audio.uiClick();
    this.player.meleeSwingTimer = 0;
    this.player.pumpTimer = 0;
    this.player.recoil = 0;
    const w = this.player.weapons[this.player.activeWeaponIdx];
    this.runWeaponsUsed.add(w.name);
    this.emitHud();
  }

  public triggerInteract() {
    if (this.isPaused || this.mode === 'TITLE_MENU') return;
    this.handleInteract();
  }

  /* --------------- V1-A M3 wiring: 圣像 / 熔炉 / 煤球 --------------- */

  /** Fresh-run reset for shrine / forge / affix / cat / inventory / daily wiring state. */
  private resetRunWiringState(): void {
    // V1-hotfix（试玩 P0）：残留战役接线必须先清零 —— 普通地牢/中途退回后，
    // 旧的 act/segment 若漏进新局，踩出口门会误触发 completeCampaignAct
    // → enterHub（老板实测「经常直接跳回圣殿大厅」的主根因之一）。
    this.campaignAct = null;
    this.campaignSegment = null;
    this.campaignBossKey = null;
    this.hiddenBossFight = null;
    this.shrineAnswered.clear();
    this.shrinePrayStacks.clear();
    this.shrineMods = [];
    this.shrineEchoCfg = null;
    this.shrineEchoRooms = 0;
    this.forgeRerollsUsed = 0;
    this.weaponAffixes.clear();
    this.affixCritEnergyCd.clear();
    this.build.setRunModifiers('shrine', []);
    this.build.setRunModifiers('affix', []);
    // V1-D: stale rush state must never leak into the next run
    this.bossRush = null;
    this.rushClearBonusGems = null;
    // V2-A: stale hidden-boss fight must never leak into the next run
    this.hiddenBossFight = null;
    // V1-B: stale equipment/daily bags must never leak into the next run
    // (the fresh bags are re-folded right after by the run starters).
    this.build.setRunModifiers('equipment', []);
    this.build.setRunModifiers('daily', []);
    this.frostOilTimer = 0;
    this.ashOilTimer = 0;
    this.dailyFactors = null;
    this.dailyParams = { ...NEUTRAL_DAILY_PARAMS };
    this.resetCatRun();
  }

  /** Campaign event-room content: the act-bundle event due in `roomId`.
   *
   * V1-B: choices carry their `requiresFlag` gate + `set` rewards through to
   * the App, and hidden options whose gate is unmet are NOT rendered (same
   * semantics as cutscene choices). A single source of truth for the gate
   * lives in `story/flagQuery.ts` (shared with CutsceneDirector + loot table).
   */
  public campaignEventForRoom(roomId: number): StoryEventDef | null {
    if (this.campaignAct === null) return null;
    const room = this.floor.rooms.find((r) => r.id === roomId);
    if (!room?.eventId) return null;
    const ev = ACT_BUNDLES_BY_ACT[this.campaignAct]?.events.find((e) => e.id === room.eventId);
    if (!ev) return null;
    const visible = filterChoicesByFlag(ev.choices, this.meta);
    if (visible.length === 0) return null;
    // ActEvent ≅ StoryEventDef (+ optional requiresFlag/set carried through).
    return {
      id: ev.id,
      act: 1,
      title: ev.title,
      lines: ev.lines,
      choices: visible.map((c) => ({
        id: c.id,
        text: c.text,
        outcome: c.outcome,
        effect: c.effect,
        ...(c.requiresFlag ? { requiresFlag: c.requiresFlag } : {}),
        ...(c.set ? { set: c.set } : {}),
      })),
    };
  }

  /** Current act volume as 1|2|3 (forge price ladder); arena runs = 1. */
  private runVolume(): 1 | 2 | 3 {
    const vol = this.campaignAct !== null ? actConfig(this.campaignAct)?.volume : undefined;
    return vol === 'frost' ? 2 : vol === 'citadel' ? 3 : 1;
  }

  /** Shrine offer behind an 'open_shrine' prop (App pauses + renders ShrineModal). */
  private openShrineAt(prop: WorldProp): void {
    const room = this.floor.rooms.find((r) => r.id === prop.roomId);
    const shrineKey = room?.shrineId as keyof typeof SHRINE_BY_ID | undefined;
    const def = shrineKey ? SHRINE_BY_ID[shrineKey] : undefined;
    if (!def) return;
    audio.uiClick();
    this.pushPause('shrine');
    gameBus.emit('shrine:offer', { shrineId: def.id, used: this.shrineAnswered.has(def.id) });
  }

  /** Snapshot for ShrineModal props (works while the modal is open). */
  public shrineOffer(shrineId: string): { shrine: ShrineDef; gold: number; used: boolean } | null {
    if (!(shrineId in SHRINE_BY_ID)) return null;
    const def = SHRINE_BY_ID[shrineId as ShrineId];
    if (!def) return null;
    return { shrine: def, gold: this.runCoins, used: this.shrineAnswered.has(def.id) };
  }

  public closeShrine(): void {
    this.popPause('shrine');
  }

  /** Pray: pay gold, fold prayModifiers into the build (BUILD_CAPS clamps), run prayEffects. */
  public prayShrine(shrineId: string): boolean {
    if (!(shrineId in SHRINE_BY_ID)) return false;
    const def = SHRINE_BY_ID[shrineId as ShrineId];
    if (!def || this.shrineAnswered.has(def.id)) return false;
    const stacks = this.shrinePrayStacks.get(def.id) ?? 0;
    if (stacks >= def.prayMaxStacks || this.runCoins < def.prayCostGold) return false;

    this.runCoins -= def.prayCostGold;
    this.shrinePrayStacks.set(def.id, stacks + 1);
    this.shrineAnswered.add(def.id);
    this.shrineMods.push(...def.prayModifiers);
    this.build.setRunModifiers('shrine', this.shrineMods);

    for (const fx of def.prayEffects ?? []) {
      if (fx.kind === 'refill_shield') {
        this.player.shield = this.player.maxShield;
        this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 12, 90);
      } else if (fx.kind === 'shield_per_rooms') {
        this.shrineEchoCfg = { rooms: fx.rooms, amount: fx.amount };
        this.shrineEchoRooms = 0;
      } else if (fx.kind === 'bonus_perk_reroll') {
        this.build.grantBonusPerkRerolls(fx.count);
      }
    }

    this.spawnBurst(this.player.x, this.player.y - 14, '#fde047', 16, 110);
    this.addFloatingText(
      this.player.x,
      this.player.y - 30,
      getLanguage() === 'zh' ? `获得祝福 ${def.name.zh}` : `${def.name.en} BLESSED`,
      '#fde047',
      1.1,
    );
    this.applyBuildStats();
    this.emitHud();
    return true;
  }

  /** Smash: instant gold + soul shards, forfeit the blessing, 3-elite ambush. */
  public smashShrine(shrineId: string): boolean {
    if (!(shrineId in SHRINE_BY_ID)) return false;
    const def = SHRINE_BY_ID[shrineId as ShrineId];
    if (!def || this.shrineAnswered.has(def.id)) return false;
    this.shrineAnswered.add(def.id);

    const reward = def.smashReward;
    const gold = Math.round(reward.gold * this.build.stats.goldMult);
    this.runCoins += gold;
    this.runGems += reward.soulGems;
    this.addFloatingText(this.player.x, this.player.y - 26, `+${gold} GOLD`, '#fbbf24', 1.1);
    if (reward.soulGems > 0) {
      this.addFloatingText(this.player.x, this.player.y - 44, `+${reward.soulGems} SOUL SHARDS`, '#7dd3fc', 1.1);
    }

    // Elite ambush: docs §4 — 3 elites of the act pool close in from the dark.
    const room = this.getRoomContaining(this.player.x, this.player.y);
    const count = Math.max(1, reward.risk.ambushElites);
    const pool: EnemyType[] =
      this.floor.biome.id === 'catacombs'
        ? ['goblin_grunt', 'bone_knight', 'goblin_sniper']
        : this.floor.biome.id === 'frost'
          ? ['frost_mage', 'bone_knight', 'cursed_turret']
          : ['flame_imp', 'citadel_heavy', 'bone_knight'];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 170 + Math.random() * 70;
      const x = this.player.x + Math.cos(ang) * dist;
      const y = this.player.y + Math.sin(ang) * dist;
      this.spawnElite(pool[i % pool.length], x, y, room?.id ?? 0);
    }
    this.showBanner(
      getLanguage() === 'zh' ? '中伏！' : 'AMBUSH!',
      getLanguage() === 'zh' ? reward.risk.warning.zh : reward.risk.warning.en,
      2.2,
    );
    this.shakeMag = Math.max(this.shakeMag, 9);
    this.spawnShockwave(this.player.x, this.player.y, 90, '#fbbf24', 0.4, 4);
    this.spawnBurst(this.player.x, this.player.y, '#fbbf24', 22, 160);
    this.emitHud();
    return true;
  }

  /** Forge room [E]: pause + open ForgeModal (payload via `forgeState()`). */
  private openForge(): void {
    audio.uiClick();
    this.forgeRerollsUsed = 0;
    this.pushPause('forge');
    gameBus.emit('forge:offer', null);
  }

  public closeForge(): void {
    this.popPause('forge');
    this.forgeRerollsUsed = 0;
  }

  /** ForgeModal props snapshot (carried weapons + affix slot order). */
  public forgeState(): {
    weapons: Array<{ weapon: WeaponDef; affixes: string[] }>;
    gold: number;
    volume: 1 | 2 | 3;
    rerollsUsed: number;
    maxRerolls: number;
  } {
    return {
      weapons: this.player.weapons.map((w) => ({ weapon: w, affixes: this.weaponAffixes.get(w.id) ?? [] })),
      gold: this.runCoins,
      volume: this.runVolume(),
      rerollsUsed: this.forgeRerollsUsed,
      maxRerolls: REFORGE_PER_FORGE_VISIT,
    };
  }

  /**
   * ForgeModal → engine: pay gold, roll the slot (keep-old = 保底， double cost,
   * falls back to the original roll when the new one scores lower), then
   * re-fold the affix modifier bag — stats apply live (实时生效).
   */
  public reforgeWeapon(weaponIndex: number, slotIndex?: number, keepOld: boolean = false): boolean {
    const weapon = this.player.weapons[weaponIndex];
    if (!weapon) return false;
    const volume = this.runVolume();
    const cost = keepOld ? reforgeKeepGoldCost(this.forgeRerollsUsed, volume) : reforgeGoldCost(this.forgeRerollsUsed, volume);
    if (this.runCoins < cost) return false;

    const current = (this.weaponAffixes.get(weapon.id) ?? [])
      .map((id) => AFFIX_BY_ID[id])
      .filter((a): a is AffixDef => Boolean(a));
    let rolled = rerollAffix(current, weapon.rarity, Math.random, weapon.kind, slotIndex);
    // 保底重抽：新词缀更差时以原词缀为准 (docs §5)。
    if (keepOld && affixListScore(rolled) < affixListScore(current)) rolled = current;

    this.runCoins -= cost;
    this.forgeRerollsUsed++;
    this.weaponAffixes.set(weapon.id, rolled.map((a) => a.id));
    this.refreshAffixModifiers();
    this.spawnBurst(this.player.x, this.player.y - 12, '#f97316', 14, 100);
    this.addFloatingText(
      this.player.x,
      this.player.y - 30,
      getLanguage() === 'zh'
        ? `重铸 · ${rolled.map((a) => a.name.zh).join('/') || '空'} · -${cost} 金币`
        : `REFORGED · ${rolled.map((a) => a.name.en).join('/') || '—'} · -${cost}g`,
      '#fde047',
      1.05,
    );
    this.applyBuildStats();
    this.emitHud();
    return true;
  }

  /** Fold every carried weapon's affix modifiers into the 'affix' run bag. */
  private refreshAffixModifiers(): void {
    const mods: BuildModifier[] = [];
    for (const w of this.player.weapons) {
      for (const id of this.weaponAffixes.get(w.id) ?? []) {
        const def = AFFIX_BY_ID[id];
        if (def) mods.push(...(def.modifiers ?? []));
      }
    }
    this.build.setRunModifiers('affix', mods);
  }

  /** Mechanism effects of the ACTIVE weapon's affixes (engine mount points). */
  private activeAffixEffects(): AffixEffect[] {
    const weapon = this.player.weapons[this.player.activeWeaponIdx];
    if (!weapon) return [];
    const out: AffixEffect[] = [];
    for (const id of this.weaponAffixes.get(weapon.id) ?? []) {
      const def = AFFIX_BY_ID[id];
      if (def) out.push(...(def.effects ?? []));
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* V1-B M3-C: 背包 / 装备 / 消耗品 / 关键证物 (meta.inventory)         */
  /* ------------------------------------------------------------------ */

  /** Normalized live bag (engine + InventoryModal read through this). */
  public inventoryState(): InventoryState {
    return normalizeInventoryState(this.meta.inventory, {
      // V1-Playtest-Fix: 背包武器目录校验（未知武器 id 读档即弃）。
      validWeaponId: (id) => id in WEAPON_MAP,
    });
  }

  /** Paper-doll weapon summary for InventoryModal (same shape as forgeState). */
  public inventoryWeapons(): Array<{ weapon: WeaponDef; affixes: string[] }> {
    return this.player.weapons.map((w) => ({ weapon: w, affixes: this.weaponAffixes.get(w.id) ?? [] }));
  }

  /** Persist one bag mutation (+ optional extra meta fields) through onMetaUpdate. */
  private commitInventory(next: InventoryState, extraMeta?: Partial<MetaProgress>): void {
    const updated: MetaProgress = { ...this.meta, ...extraMeta, inventory: next };
    this.meta = updated;
    this.callbacks.onMetaUpdate(updated);
  }

  /** Re-fold the 'equipment' run bag from meta.inventory; live-effective. */
  private refreshEquipmentModifiers(): void {
    this.build.setRunModifiers('equipment', activeEquipmentModifiers(this.inventoryState()));
    if (this.mode === 'PLAYING') {
      this.applyBuildStats();
      this.emitHud();
    }
  }

  /** [I] / HUD bag button: pause + open InventoryModal (App listens on the bus). */
  public openInventory(): void {
    if (this.mode === 'TITLE_MENU' || this.pauseReasons.has('inventory')) return;
    this.pushPause('inventory');
    gameBus.emit('inventory:open', { inSanctuary: this.mode === 'HUB' });
  }

  /** InventoryModal close (App also emits on [I]-toggle; both are idempotent). */
  public closeInventory(): void {
    if (!this.pauseReasons.has('inventory')) return;
    this.popPause('inventory');
    gameBus.emit('inventory:closed', null);
  }

  /** Equip a bag item (slot omitted = auto-resolve). Live-effective in runs. */
  public equipInventoryItem(itemId: string, slot?: EquipSlot): boolean {
    const cur = this.inventoryState();
    if (!EQUIPMENT_BY_ID[itemId] || !cur.bagEquipment.includes(itemId)) return false;
    const next = equipItem(cur, itemId, slot);
    if (next === cur) return false;
    this.commitInventory(next);
    this.refreshEquipmentModifiers();
    audio.pickupWeapon();
    const def = EQUIPMENT_BY_ID[itemId];
    this.addFloatingText(
      this.player.x,
      this.player.y - 26,
      getLanguage() === 'zh' ? `装备 ${def.name.zh}` : `EQUIPPED ${def.name.en}`,
      '#c99762',
      1.0,
    );
    return true;
  }

  /** Unequip one slot (back to bag). Live-effective in runs. */
  public unequipInventorySlot(slot: EquipSlot): boolean {
    const cur = this.inventoryState();
    const next = unequipSlot(cur, slot);
    if (next === cur) return false;
    this.commitInventory(next);
    this.refreshEquipmentModifiers();
    audio.uiClick();
    return true;
  }

  /**
   * 分解一件装备：圣所（HUB）返 `meta.soulGems`；局内返本局魂晶（runGems）。
   * 返回 `{ ok, gems }`（gems = 0 即未分解：已装备 / 背包里没有）。
   */
  public salvageInventoryItem(itemId: string): { ok: boolean; gems: number } {
    const res = salvageEquipment(this.inventoryState(), itemId);
    if (res.soulGems <= 0) return { ok: false, gems: 0 };
    if (this.mode === 'PLAYING') {
      this.commitInventory(res.state);
      this.runGems += res.soulGems;
    } else {
      this.commitInventory(res.state, { soulGems: this.meta.soulGems + res.soulGems });
    }
    audio.pickupGem();
    this.addFloatingText(this.player.x, this.player.y - 22, `+${res.soulGems} SOUL SHARDS`, '#7dd3fc', 1.0);
    this.emitHud();
    return { ok: true, gems: res.soulGems };
  }

  /**
   * V1-Boss-And-Build-Polish: 一键安全分解背包里未穿戴的冗余重复装备。
   * 安全不变式（纯函数 salvageDuplicateEquipment）：已穿戴槽位 / 武器 /
   * 消耗品 / 证物绝不触碰；未穿戴的 defId 至少保留 1 件；魂晶按
   * `salvageSoulGems` 逐件累加（局内入 runGems，圣所入 meta.soulGems）。
   * 返回 `{ ok, count, gems }`（ok = false 即无冗余可分解）。
   */
  public salvageDuplicateInventoryItems(): { ok: boolean; count: number; gems: number } {
    const res = salvageDuplicateEquipment(this.inventoryState());
    if (res.salvagedCount <= 0) return { ok: false, count: 0, gems: 0 };
    if (this.mode === 'PLAYING') {
      this.commitInventory(res.next);
      this.runGems += res.soulGems;
    } else {
      this.commitInventory(res.next, { soulGems: this.meta.soulGems + res.soulGems });
    }
    audio.pickupGem();
    const zhSalv = getLanguage() === 'zh';
    this.addFloatingText(
      this.player.x,
      this.player.y - 22,
      zhSalv ? `分解 ×${res.salvagedCount} → +${res.soulGems} 魂晶` : `SALVAGED ×${res.salvagedCount} → +${res.soulGems} SHARDS`,
      '#7dd3fc',
      1.0,
    );
    this.emitHud();
    return { ok: true, count: res.salvagedCount, gems: res.soulGems };
  }

  /**
   * 使用消耗品：库存扣减（纯函数）+ 引擎侧效果执行。
   * 开锁器是被动道具（对暗门按 [E] 消耗），直接使用会被拒绝并提示。
   */
  public useInventoryConsumable(itemId: string): boolean {
    const def = CONSUMABLE_BY_ID[itemId];
    if (!def) return false;
    if (def.effect.kind === 'lockpick') {
      this.addFloatingText(
        this.player.x,
        this.player.y - 22,
        getLanguage() === 'zh' ? '对暗门按 [E] 使用' : 'Use [E] at a secret door',
        '#fbbf24',
        1.0,
      );
      return false;
    }
    const res = useConsumable(this.inventoryState(), itemId);
    if (!res.used) return false;
    this.commitInventory(res.state);
    this.executeConsumableEffect(def.effect);
    return true;
  }

  /** 消耗品效果执行（引擎挂载点；数值定义见 vol1Items.ts）。 */
  /* ---------- V1-Playtest-Fix: 背包武器仓（储藏 / 装配 / 分解） ---------- */

  /**
   * 背包武器装配至主手（hand=0）/ 副手（hand=1）。
   * 原手武器自动退回背包（上限满则拒绝，保持原状）；词条快照跟随出入包。
   */
  public equipBagWeaponToHand(uid: string, hand: 0 | 1): boolean {
    const cur = this.inventoryState();
    const entry = cur.bagWeapons.find((w) => w.uid === uid);
    if (!entry) return false;
    const newDef = WEAPON_MAP[entry.weaponId];
    if (!newDef) return false;
    const res = equipBagWeapon(
      cur,
      uid,
      hand,
      this.player.weapons.map((w) => ({
        weaponId: w.id,
        affixes: this.weaponAffixes.get(w.id) ?? [],
      })),
    );
    if (!res.ok || !res.equipped) return false;
    if (res.displaced) {
      const back = addBagWeapon(res.state, res.displaced.weaponId, {
        affixes: res.displaced.affixes,
      });
      if (!back.added) return false; // 背包满：拒绝换装，保持原状
      this.commitInventory(back.state);
    } else {
      this.commitInventory(res.state);
    }
    this.player.weapons[hand] = newDef;
    this.weaponAffixes.set(newDef.id, res.equipped.affixes);
    this.runWeaponsUsed.add(newDef.name);
    audio.pickupWeapon();
    const zh = getLanguage() === 'zh';
    this.addFloatingText(
      this.player.x,
      this.player.y - 26,
      zh ? `装备 ${newDef.name}（${hand === 0 ? '主手' : '副手'}）` : `${newDef.name} → ${hand === 0 ? 'MAIN' : 'OFF'}`,
      RARITY_COLORS[newDef.rarity],
      1.0,
    );
    this.emitHud();
    return true;
  }

  /** 一键互换主副手（手里武器不变，只换持握位；状态不重置射击节奏）。 */
  public swapHands(): boolean {
    if (this.player.weapons.length !== 2) return false;
    const [main, off] = this.player.weapons;
    this.player.weapons = [off, main];
    this.player.activeWeaponIdx = this.player.activeWeaponIdx === 0 ? 1 : 0;
    audio.uiClick();
    const zh = getLanguage() === 'zh';
    this.addFloatingText(
      this.player.x,
      this.player.y - 26,
      zh ? '主副手已互换' : 'HANDS SWAPPED',
      '#7dd3fc',
      0.9,
    );
    this.emitHud();
    return true;
  }

  /** 分解一把背包武器换魂晶（稀有度表；局内入本局 runGems，圣所入 soulGems）。 */
  public salvageBagWeaponByUid(uid: string): { ok: boolean; gems: number } {
    const res = salvageBagWeapon(this.inventoryState(), uid, (id) => WEAPON_MAP[id]?.rarity);
    if (res.soulGems <= 0) return { ok: false, gems: 0 };
    if (this.mode === 'PLAYING') {
      this.commitInventory(res.state);
      this.runGems += res.soulGems;
    } else {
      this.commitInventory(res.state, { soulGems: this.meta.soulGems + res.soulGems });
    }
    audio.pickupGem();
    this.addFloatingText(this.player.x, this.player.y - 22, `+${res.soulGems} SOUL SHARDS`, '#7dd3fc', 1.0);
    this.emitHud();
    return { ok: true, gems: res.soulGems };
  }

  /**
   * 卷一爽快爆装：随机一把非传说、且当前未持握的武器收入背包武器仓
   * （横幅 + 浮字提示「获得武器 · 已入背包」）。满仓时返回 false。
   */
  public grantBagWeaponDrop(): boolean {
    const held = new Set(this.player.weapons.map((w) => w.id));
    const pool = WEAPONS.filter((w) => w.rarity !== 'legendary' && !held.has(w.id));
    if (pool.length === 0) return false;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const res = addBagWeapon(this.inventoryState(), pick.id);
    if (!res.added) return false;
    this.commitInventory(res.state);
    const zh = getLanguage() === 'zh';
    this.showBanner(zh ? '获得武器 · 已入背包' : 'WEAPON ACQUIRED', pick.name, 2.0);
    this.addFloatingText(
      this.player.x,
      this.player.y - 34,
      pick.name,
      RARITY_COLORS[pick.rarity],
      1.15,
    );
    this.spawnBurst(this.player.x, this.player.y - 10, RARITY_COLORS[pick.rarity], 14, 110);
    audio.pickupWeapon();
    this.emitLootUnread('weapon', pick.id);
    this.emitHud();
    return true;
  }

  /** 随机一件未拥有的卷一装备入包（复用 grantLoot 横幅/旗标通道）。 */
  private grantUnownedEquipmentDrop(): boolean {
    const inv = this.inventoryState();
    const ownedIds = new Set<string>([
      ...inv.bagEquipment,
      ...(Object.values(inv.equipped).filter(Boolean) as string[]),
    ]);
    const pool = VOL1_EQUIPMENT.filter((d) => !ownedIds.has(d.id));
    if (pool.length === 0) return false;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const act = this.campaignAct ?? 1;
    return this.grantLoot({ source: 'elite_pool', act, item: { kind: 'equipment', id: pick.id } });
  }

  private executeConsumableEffect(effect: { kind: string; amount?: number; duration?: number }): void {
    switch (effect.kind) {
      case 'heal': {
        const amount = Math.max(1, Math.round(effect.amount ?? 0));
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + amount);
        this.addFloatingText(this.player.x, this.player.y - 24, `+${amount} HP`, '#4ade80', 1.05);
        this.spawnBurst(this.player.x, this.player.y, '#4ade80', 10, 90);
        break;
      }
      case 'shield': {
        const amount = Math.max(1, Math.round(effect.amount ?? 0));
        this.player.shield = Math.min(this.player.maxShield, this.player.shield + amount);
        this.addFloatingText(this.player.x, this.player.y - 24, `+${amount} SHIELD`, '#38bdf8', 1.05);
        this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 10, 90);
        break;
      }
      case 'enchant_frost': {
        this.frostOilTimer = Math.max(this.frostOilTimer, effect.duration ?? 30);
        this.addFloatingText(
          this.player.x,
          this.player.y - 24,
          getLanguage() === 'zh' ? `❄ 寒霜附魔 ${Math.round(this.frostOilTimer)}s` : `❄ FROST ${Math.round(this.frostOilTimer)}s`,
          '#7dd3fc',
          1.05,
        );
        this.showBanner(
          getLanguage() === 'zh' ? '寒霜附魔' : 'FROST COAT',
          getLanguage() === 'zh' ? `${Math.round(this.frostOilTimer)} 秒内命中附带霜冻` : `hits chill for ${Math.round(this.frostOilTimer)}s`,
          1.6,
        );
        break;
      }
      case 'enchant_ash': {
        this.ashOilTimer = Math.max(this.ashOilTimer, effect.duration ?? 30);
        this.addFloatingText(
          this.player.x,
          this.player.y - 24,
          getLanguage() === 'zh' ? `✦ 灰烬附魔 ${Math.round(this.ashOilTimer)}s` : `✦ ASH ${Math.round(this.ashOilTimer)}s`,
          '#f97316',
          1.05,
        );
        this.showBanner(
          getLanguage() === 'zh' ? '灰烬附魔' : 'ASH COAT',
          getLanguage() === 'zh' ? `${Math.round(this.ashOilTimer)} 秒内命中附带灼烧` : `hits burn for ${Math.round(this.ashOilTimer)}s`,
          1.6,
        );
        break;
      }
      default:
        break; // lockpick is passive (handled at the secret-wall mount)
    }
    this.emitHud();
  }

  /* ------------------------------------------------------------------ */
  /* V1-B: vol-1 loot table grants (boss / elite / event rewards)        */
  /* ------------------------------------------------------------------ */

  /**
   * 发放一条掉落规则：背包写入 + 关键证物旗标镜像 + 提交 meta。
   * `requiresFlag` 不满足时静默跳过（跨幕回响链的门禁）。
   */
  private grantLoot(drop: LootDrop): boolean {
    if (!dropRequiresMet(drop, this.meta)) return false;
    const cur = this.inventoryState();
    const res = grantLootItem(cur, drop.item);
    if (!res.granted) return false;
    const flag = drop.grantFlag ?? res.flagToWrite;
    if (flag && !this.meta.storyFlags.clues.includes(flag)) {
      this.commitInventory(res.state, {
        storyFlags: { ...this.meta.storyFlags, clues: [...this.meta.storyFlags.clues, flag].sort() },
      });
    } else {
      this.commitInventory(res.state);
    }
    // V1-Exploration-Loop: 新装备 / 新证物入包 → HUD 背包未读徽标（消耗品不计）。
    if (drop.item.kind === 'equipment' || drop.item.kind === 'key_item') {
      this.emitLootUnread(drop.item.kind, drop.item.id);
    }
    this.announceLoot(drop);
    return true;
  }

  /**
   * V1-Exploration-Loop: 新装备 / 新武器 / 主线证物入包 → `loot:unread`
   * 总线事件。App 累加未读数（打开背包清零）——纯 UI 状态，不污染存档。
   */
  private emitLootUnread(kind: 'equipment' | 'weapon' | 'key_item', itemId: string): void {
    gameBus.emit('loot:unread', { kind, itemId });
  }

  /** Loot toast: banner (rarity/name) + floating line; key items also hint where they bind. */
  private announceLoot(drop: LootDrop): void {
    const zh = getLanguage() === 'zh';
    let name = drop.item.id;
    let color = '#fbbf24';
    if (drop.item.kind === 'equipment') {
      const def = EQUIPMENT_BY_ID[drop.item.id];
      if (def) {
        name = zh ? def.name.zh : def.name.en;
        color = def.rarity === 'legendary' ? '#f43f5e' : def.rarity === 'epic' ? '#f59e0b' : def.rarity === 'rare' ? '#38bdf8' : '#cbd5e1';
      }
    } else if (drop.item.kind === 'consumable') {
      const def = CONSUMABLE_BY_ID[drop.item.id];
      if (def) name = zh ? def.name.zh : def.name.en;
    } else {
      const def = KEY_ITEM_BY_ID[drop.item.id];
      if (def) {
        name = zh ? def.name.zh : def.name.en;
        color = '#fde047';
      }
    }
    const label =
      drop.item.kind === 'key_item' ? (zh ? '获得证物' : 'EVIDENCE ACQUIRED')
      : drop.item.kind === 'equipment' ? (zh ? '获得装备' : 'GEAR ACQUIRED')
      : (zh ? '获得补给' : 'SUPPLIES ACQUIRED');
    this.showBanner(label, name, 2.4);
    this.addFloatingText(this.player.x, this.player.y - 34, name, color, 1.15);
    this.spawnBurst(this.player.x, this.player.y - 10, color, 14, 110);
    audio.pickupGem();
    this.emitHud();
  }

  /** 幕 Boss 必掉（vol-1: acts 1..10；重复获取自动去重）+ 保底背包武器。 */
  private grantBossLoot(act: number): void {
    for (const drop of bossDropsForAct(act)) this.grantLoot(drop);
    // V1-Playtest-Fix: 幕 Boss 稳定掉一把卷一武器（收入背包武器仓）。
    this.grantBagWeaponDrop();
  }

  /* ------------------------------------------------------------------ */
  /* V1-B: campaign event settle (requiresFlag 过滤 + set + 事件房奖励)   */
  /* ------------------------------------------------------------------ */

  /**
   * 事件房选项结算：effect → set 旗标/证物 → vol-1 事件房奖励。
   * （选项渲染前的 requiresFlag 过滤在 campaignEventForRoom 里完成。）
   */
  public applyCampaignEventChoice(
    eventId: string,
    choice: { id: string; effect: string; set?: Record<string, boolean | number | string> },
  ): void {
    this.applyEventEffect(choice.effect);
    if (choice.set) {
      const next = applyCutsceneChoiceSet(this.meta, choice.set);
      if (next !== this.meta) {
        this.meta = next;
        this.callbacks.onMetaUpdate(next);
      }
    }
    const reward = eventRewardForChoice(eventId, choice.id);
    if (reward) this.grantLoot(reward);
    this.emitHud();
  }

  /* ------------------------------------------------------------------ */
  /* V1-B: 每日挑战（Act 03 通关解锁；因子挂 BuildManager 'daily' bag）   */
  /* ------------------------------------------------------------------ */

  /** UI gate: Act 03 cleared → daily entry visible / startable. */
  public get dailyUnlocked(): boolean {
    return isDailyUnlocked(this.meta);
  }

  /** Today's picked daily set (null while not on a daily run). */
  public get dailyFactorSet(): DailyFactorSet | null {
    return this.dailyFactors;
  }

  /**
   * 开始今日挑战：竞技场 run + 因子 modifiers（'daily' bag，受 BUILD_CAPS 钳制）
   * + 引擎规则参数（敌人数量/移速/额外精英/毒池）+ 开局遗物赠礼。
   */
  public startDailyRun(): boolean {
    if (!isDailyUnlocked(this.meta)) return false;
    const set = pickDailyFactorSet(todayDateKey());
    this.startNewRun(0, 0); // resets run wiring (incl. stale daily state)
    this.dailyFactors = set;
    this.dailyParams = dailyEngineParams(set.factors);
    this.build.setRunModifiers('daily', dailyBuildModifiers(set.factors));
    for (const f of set.factors) {
      if (!f.startRelic) continue;
      for (let i = 0; i < f.startRelic.count; i++) {
        const relic = this.build.grantRandomRelicOfRarity(f.startRelic.rarity);
        if (relic) {
          const loc = getLanguage() === 'zh' ? relic.name.zh : relic.name.en;
          gameBus.emit('relic:acquired', { id: relic.id, name: loc, rarity: relic.rarity });
        }
      }
    }
    this.applyBuildStats();
    this.showBanner(
      getLanguage() === 'zh' ? `每日挑战 ${set.dateKey}` : `DAILY ${set.dateKey}`,
      set.factors.map((f) => (getLanguage() === 'zh' ? f.name.zh : f.name.en)).join(' · ')
        + ` ×${set.scoreMult.toFixed(2)}`,
      3.2,
    );
    this.emitHud();
    return true;
  }

  /** DEV/QA: live daily snapshot. */
  public devDailyInfo(): Record<string, unknown> {
    return {
      unlocked: this.dailyUnlocked,
      active: this.dailyFactors?.dateKey ?? null,
      factors: this.dailyFactors?.factors.map((f) => f.id) ?? [],
      scoreMult: this.dailyFactors?.scoreMult ?? null,
      params: this.dailyParams,
    };
  }

  /* --------------- V1-D modes: 誓约碑 / Boss Rush 入口 --------------- */

  /** 圣所「誓约碑」循环调档（0→1→…→5→0），写 meta.oathLevel（通关第一卷解锁）。 */
  private cycleOathAtHub(): void {
    if (this.mode !== 'HUB') return;
    if (!isOathUnlocked(this.meta)) {
      audio.uiClick();
      this.addFloatingText(
        this.player.x,
        this.player.y - 44,
        getLanguage() === 'zh' ? '通关第一卷后解锁' : 'CLEAR VOLUME I TO UNLOCK',
        '#94a3b8',
        1.5,
      );
      this.spawnBurst(this.player.x, this.player.y - 8, '#64748b', 6, 60);
      return;
    }
    const next = (normalizeOathLevel(this.meta.oathLevel) + 1) % (OATH_MAX_LEVEL + 1);
    const def = oathLevelDef(next);
    const updatedMeta: MetaProgress = { ...this.meta, oathLevel: next };
    this.meta = updatedMeta;
    this.callbacks.onMetaUpdate(updatedMeta);
    audio.upgradeBuy();
    const zh = getLanguage() === 'zh';
    const effectBits = [
      `HP ×${def.enemyHpMult.toFixed(2)}`,
      `SPD ×${def.projSpeedMult.toFixed(2)}`,
      `★ +${Math.round(def.eliteChanceAdd * 100)}%`,
      `◆ ×${def.gemRewardMult.toFixed(2)}`,
      def.bossEliteDamageBonus > 0 ? (zh ? '首领/精英伤 +1' : 'BOSS/ELITE +1') : null,
      def.normalDamageBonus > 0 ? (zh ? '常规伤 +1' : 'NORMAL +1') : null,
    ].filter(Boolean);
    this.showBanner(
      zh ? def.name.zh : def.name.en,
      effectBits.join(' · '),
      3.2,
    );
    this.spawnShockwave(this.player.x, this.player.y, 66, next > 0 ? '#ef4444' : '#38bdf8', 0.34, 4);
    this.emitHud();
  }

  /**
   * 圣所「Boss Rush 门」→ 连战（V1-D 第一卷档 / V2-A 第二卷档）。走 startNewRun
   * 复用全部 run 复位逻辑，随后落位单间竞技场；通关对应卷收官幕解锁。
   */
  public startBossRush(tier: BossRushTierId = BOSS_RUSH_VOL1_ID, opts: { finaleTrial?: boolean } = {}): boolean {
    if (!isBossRushTierUnlocked(tier, this.meta)) return false;
    const rushDef = bossRushDef(tier);
    if (rushDef.bossKeys.length === 0) return false;
    this.startNewRun(0, 0); // resets run wiring (incl. stale rush state) + oath lock-in
    const headEntry = bossEntry(rushDef.bossKeys[0]);
    this.floor = buildBossRushArena(
      headEntry?.name ?? 'BOSS RUSH',
      headEntry?.subtitle ?? '',
      bossRushStageLabel(tier),
    );
    this.campaignBossKey = rushDef.bossKeys[0];
    this.bossRush = {
      tier,
      bossKeys: rushDef.bossKeys,
      index: 0,
      startMs: performance.now(),
      supplyDone: false,
      ...(opts.finaleTrial ? { finaleTrial: true } : {}),
    };
    // V3-A: 终章试炼从门口重新计时（actBestSeconds[30] 只记试炼时长）。
    if (opts.finaleTrial) this.campaignActStartMs = performance.now();
    this.player.x = this.floor.spawnX;
    this.player.y = this.floor.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.shield = this.player.maxShield;
    this.pet.x = this.player.x - 24;
    this.pet.y = this.player.y + 8;
    this.camX = this.player.x;
    this.camY = this.player.y;
    audio.setMusicTrack('dungeon');
    const zh = getLanguage() === 'zh';
    const volTag =
      tier === BOSS_RUSH_VOL1_ID
        ? zh ? '卷一' : 'vol-1'
        : tier === 'vol2'
          ? zh ? '霜窟' : 'frost'
          : zh ? '黑曜堡' : 'citadel';
    this.showBanner(
      zh ? rushDef.name.zh : rushDef.name.en,
      zh
        ? `${rushDef.bossKeys.length} 位${volTag} Boss 连战 · 每杀喘息回复 · 第 5 位后补给 · 当前誓约 ${this.runOathLevel}`
        : `${rushDef.bossKeys.length} ${volTag} bosses · breath heal per kill · supply after #5 · oath ${this.runOathLevel}`,
      3.4,
    );
    gameBus.emit('bossrush:started', { bossCount: rushDef.bossKeys.length, oathLevel: this.runOathLevel });
    this.emitHud();
    return true;
  }

  /** V1-D 兼容别名：第一卷档连战入口。 */
  public startBossRushVol1(): boolean {
    return this.startBossRush(BOSS_RUSH_VOL1_ID);
  }

  /** V2-A: 圣所「Boss Rush · VOL.2」门（通关 Act 20 解锁）→ 第二卷连战。 */
  public startBossRushVol2(): boolean {
    return this.startBossRush('vol2');
  }

  /* --------------- V2-A: 可选隐藏 Boss（act14 霜镜裂隙）--------------- */

  /**
   * [E] at the hidden rift prop: close the rift, lock the host room and spawn
   * the optional hidden boss. The App plays the act's hiddenIntro cutscene
   * (boss_entrance card) off 'campaign:hidden_boss_engaged'; the engine pause
   * from the cutscene keeps the fight frozen until the intro ends.
   */
  private engageHiddenBoss(prop: WorldProp): void {
    const act = this.campaignAct;
    const bossKey = act !== null ? hiddenBossKey(act) : undefined;
    if (act === null || !bossKey || this.hiddenBossFight) return;
    const room = this.floor.rooms.find((r) => r.id === prop.roomId);
    if (!room) return;
    // one-way entry: the rift seals behind the player
    this.floor.props = this.floor.props.filter((p) => p.id !== prop.id);
    this.hiddenBossFight = { act, bossKey, roomId: room.id };
    room.active = true;
    room.cleared = false;
    audio.bossIntro();
    audio.setMusicTrack('boss');
    this.spawnHiddenBoss(room, bossKey);
    gameBus.emit('campaign:hidden_boss_engaged', { act, bossKey });
    this.emitHud();
  }

  /** Catalog-driven hidden boss spawn (same runtime as spawnBoss, own room). */
  private spawnHiddenBoss(room: RoomDef, bossKey: string): void {
    const catalog = bossEntry(bossKey);
    const cx = (room.tx + room.tw / 2) * TILE_SIZE;
    const cy = (room.ty + room.th / 2) * TILE_SIZE - 40;
    const boss = this.createEnemy(((catalog?.spriteBase as EnemyType) || 'frost_mage'), cx, cy, room.id, {
      entityClass: 'boss',
      catalogKey: bossKey,
      ...(this.campaignAct !== null ? { campaignAct: this.campaignAct } : {}),
      ...(catalog
        ? {
            name: catalog.name,
            hpOverride: catalog.base.hp,
            speedOverride: catalog.base.speed,
            // V1-Playtest-Fix: 隐藏 Boss 同样走 Boss 放大 + 安全碰撞膨胀。
            radiusOverride: Math.round(
              catalog.base.radius * bossCollisionRadiusMult(bossVisualScale(catalog)),
            ),
            scaleMult: bossVisualScale(catalog),
          }
        : {}),
    });
    boss.stateTimer = 1.65; // dramatic entrance synced with the hidden intro card
    if (catalog) {
      this.bossCatalogByKey.set(boss.id, catalog);
      this.bossPatterns.set(boss.id, initBossPatternRuntime());
      this.bossIntro = {
        bossType: 'frost_mage',
        // V3-A: 隐藏 Boss 登场卡名本地化（霜镜女妖·白魇 / 残誓骑士·加雷斯 / 深渊回响）。
        name: bossDisplayText(bossKey, getLanguage() === 'zh' ? 'zh' : 'en', catalog.name),
        subtitle: catalog.subtitle,
        accentColor: catalog.accentColor,
      };
      this.bossIntroTimer = 2.1;
    }
  }

  /**
   * Optional hidden boss victory (engine-side): actBossesDefeated registry
   * write (NOT an act clear), extra rewards (random relic + soul gems), then
   * unlock the arena room — the run continues toward the regular act boss.
   */
  private settleHiddenBossKill(e: EnemyEntity): void {
    const fight = this.hiddenBossFight;
    if (!fight) return;
    this.hiddenBossFight = null;
    const act = fight.act;
    const bossKey = fight.bossKey;

    if (!this.meta.actBossesDefeated.includes(bossKey)) {
      const updatedMeta: MetaProgress = {
        ...this.meta,
        actBossesDefeated: [...this.meta.actBossesDefeated, bossKey],
      };
      this.meta = updatedMeta;
      this.callbacks.onMetaUpdate(updatedMeta);
    }

    // V3-A: 深渊回响击杀同步写入 bossesDefeated（canonical 'ABYSS ECHO'）——
    // resolveEnding 的 abyss 分支（结局可达性）读这张注册表；加雷斯/白魇不是
    // 剧情 Boss，不写。
    if (bossKey === 'boss_abyss_echo' && !this.meta.bossesDefeated.includes('ABYSS ECHO')) {
      const withEcho: MetaProgress = {
        ...this.meta,
        bossesDefeated: [...this.meta.bossesDefeated, 'ABYSS ECHO'],
      };
      this.meta = withEcho;
      this.callbacks.onMetaUpdate(withEcho);
    }

    const zh = getLanguage() === 'zh';
    const relic = this.build.grantRandomRelic();
    if (relic) {
      const loc = zh ? relic.name.zh : relic.name.en;
      gameBus.emit('relic:acquired', { id: relic.id, name: loc, rarity: relic.rarity });
      this.showBanner(zh ? '隐藏层通关 · 获得遗物' : 'HIDDEN LAYER CLEAR · RELIC', loc, 3);
      this.applyBuildStats();
    }
    this.runGems += 60;
    this.addFloatingText(this.player.x, this.player.y - 40, zh ? '+60 魂晶' : '+60 GEMS', '#67e8f9', 1.4);

    const room = this.floor.rooms.find((r) => r.id === fight.roomId);
    if (room) {
      room.active = false;
      room.cleared = true;
    }
    audio.setMusicTrack('dungeon');
    this.spawnBurst(e.x, e.y, '#e2e8f0', 30, 180);
    gameBus.emit('campaign:hidden_boss_defeated', { act, bossKey });
    this.emitHud();
  }

  /** Boss kill in a rush run → next boss / mid supply / final settle. */
  private advanceBossRush(): void {
    const rush = this.bossRush;
    if (!rush) return;
    // 清屏敌方弹幕（连战间隔仁慈）
    this.projectiles = this.projectiles.filter((pr) => pr.fromPlayer);
    rush.index += 1;

    if (rush.index >= rush.bossKeys.length) {
      // ---- 终盘结算：记录最佳秒数 + 胜利结算 ----
      const secs = Math.max(1, Math.round((performance.now() - rush.startMs) / 1000));
      const prev = this.meta.bossRushBestSeconds?.[rush.tier];
      const best = settleBossRushRecord(prev, secs);
      const updatedMeta: MetaProgress = {
        ...this.meta,
        bossRushBestSeconds: { ...(this.meta.bossRushBestSeconds ?? {}), [rush.tier]: best },
      };
      this.meta = updatedMeta;
      this.callbacks.onMetaUpdate(updatedMeta);
      this.rushClearBonusGems = bossRushClearBonusGems(secs, prev);
      const zh = getLanguage() === 'zh';
      this.showBanner(
        zh ? `BOSS RUSH 通关 · ${secs} 秒` : `BOSS RUSH CLEAR · ${secs}s`,
        prev === undefined || best < prev
          ? zh ? '新纪录！' : 'NEW RECORD!'
          : zh ? `最佳 ${best} 秒` : `BEST ${best}s`,
        3.6,
      );
      // V3-A: Act 30 终章试炼通关 → 直接结算 Act 30 通关（推进 meta、回圣所），
      // 奖金银包进本局 runGems（completeCampaignAct 一并落账），尾声由
      // hub_interlude(act=30) 触发。圣所门开启的同档 rush 走原 finishRun。
      if (rush.finaleTrial && this.campaignAct === 30) {
        const bonus = this.rushClearBonusGems ?? 120;
        this.runGems += bonus;
        this.rushClearBonusGems = null;
        this.bossRush = null;
        this.completeCampaignAct();
        return;
      }
      this.bossRush = null;
      this.finishRun(true);
      return;
    }

    // ---- 间歇补给（V1-E 节奏曲线：每杀轻喘息 · 第 5 位后一次性中场补给）----
    const interlude = bossRushInterlude(rush.index, bossRushDef(rush.tier), rush.supplyDone);
    if (interlude === 'supply') {
      rush.supplyDone = true;
      this.player.hp = this.player.maxHp;
      this.player.shield = this.player.maxShield;
      this.player.energy = this.player.maxEnergy;
      this.player.iFrames = Math.max(this.player.iFrames, 1.0);
      const offer = this.build.offerPerkChoices('boss');
      if (offer) {
        this.pushPause('perk');
        gameBus.emit('perk:offer', offer);
      }
      const zh = getLanguage() === 'zh';
      this.showBanner(zh ? '中场补给' : 'SUPPLY DROP', zh ? '状态回满 · 三选一强化' : 'Fully restored · pick 1 of 3', 2.8);
    } else if (interlude === 'breath') {
      // V1-E: 每击杀 1 位 Boss 后的轻量喘息回复（+1 护盾 + 20% 能量，飘字反馈）。
      const healed = bossRushBreathApply(
        this.player.shield,
        this.player.energy,
        this.player.maxShield,
        this.player.maxEnergy,
      );
      this.player.shield = healed.shield;
      this.player.energy = healed.energy;
      const zh = getLanguage() === 'zh';
      this.addFloatingText(
        this.player.x,
        this.player.y - 22,
        zh ? `+${BOSS_RUSH_BREATH_SHIELD} 护盾` : `+${BOSS_RUSH_BREATH_SHIELD} SHIELD`,
        '#94a3b8',
        0.95,
      );
      this.addFloatingText(
        this.player.x,
        this.player.y - 40,
        zh ? `+${Math.round(BOSS_RUSH_BREATH_ENERGY_PCT * 100)}% 能量` : `+${Math.round(BOSS_RUSH_BREATH_ENERGY_PCT * 100)}% ENERGY`,
        '#60a5fa',
        0.95,
      );
      this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 8, 70);
    }

    // ---- 下一场 Boss ----
    const nextKey = rush.bossKeys[rush.index];
    this.campaignBossKey = nextKey;
    const room = this.floor.rooms.find((r) => r.type === 'boss');
    if (room) this.spawnBoss(room);
    const entry = bossEntry(nextKey);
    const zh = getLanguage() === 'zh';
    this.showBanner(
      `${rush.index + 1} / ${rush.bossKeys.length} · ${entry?.name ?? nextKey}`,
      entry?.subtitle ?? '',
      2.8,
    );
    audio.bossIntro();
    audio.setMusicTrack('boss');
    if (entry) {
      this.bossIntro = {
        bossType: 'boss_warden',
        // V3-A: 连战登场卡名本地化。
        name: bossDisplayText(nextKey, getLanguage() === 'zh' ? 'zh' : 'en', entry.name),
        subtitle: entry.subtitle,
        accentColor: entry.accentColor,
      };
      this.bossIntroTimer = 2.1;
    }
    this.emitHud();
  }

  /** DEV/QA: live rush snapshot. */
  public devBossRushInfo(): Record<string, unknown> {
    return {
      unlocked: isBossRushVol1Unlocked(this.meta),
      active: this.bossRush !== null,
      index: this.bossRush?.index ?? null,
      supplyDone: this.bossRush?.supplyDone ?? null,
      oath: this.runOathLevel,
      best: this.meta.bossRushBestSeconds?.[BOSS_RUSH_VOL1.id] ?? null,
    };
  }

  /** DEV staging: grant a bag equipment id (screenshot/QA hooks). */
  public devGrantEquipment(itemId: string): string {
    const res = grantLootItem(this.inventoryState(), { kind: 'equipment', id: itemId });
    if (!res.granted) return 'failed (unknown id or owned)';
    this.commitInventory(res.state);
    return `gear ${itemId} → bag`;
  }

  /** DEV staging (V1-Playtest-Fix): 存一把武器入背包仓（缺省随机非传说）。 */
  public devGrantBagWeapon(weaponId?: string): string {
    if (weaponId) {
      const def = WEAPON_MAP[weaponId];
      if (!def) return 'failed (unknown weapon id)';
      const res = addBagWeapon(this.inventoryState(), def.id);
      if (!res.added) return 'bag full';
      this.commitInventory(res.state);
      return `stored ${def.id}`;
    }
    return this.grantBagWeaponDrop() ? 'stored random weapon' : 'failed (no pool / bag full)';
  }

  /** DEV staging (V1-Playtest-Fix): 手动触发当前 Boss 的地面预警（截图 QA）。 */
  public devBossTelegraph(kind: string = 'charge'): string {
    const boss = this.enemies.find((e) => e.entityClass === 'boss');
    if (!boss) return 'no boss alive';
    const accent = this.bossCatalogByKey.get(boss.id)?.accentColor ?? this.floor.biome.accent;
    this.ensureBossFx(boss.id).telegraph = {
      kind,
      angle: Math.atan2(this.player.y - boss.y, this.player.x - boss.x),
      timeLeft: 1.2,
      total: 1.2,
      accent,
    };
    return `telegraph ${kind} on boss ${boss.id}`;
  }

  /** DEV staging (V1-Playtest-Fix): 手动触发转阶段演出（脉冲 + 台词 + 冲击波）。 */
  public devBossPhasePulse(): string {
    const boss = this.enemies.find((e) => e.entityClass === 'boss');
    if (!boss) return 'no boss alive';
    const entry = this.bossCatalogByKey.get(boss.id);
    const fx = this.ensureBossFx(boss.id);
    fx.pulse = 1.6;
    boss.hitFlash = Math.max(boss.hitFlash, 0.35);
    if (this.screenShakeEnabled()) this.shakeMag = Math.max(this.shakeMag, 5);
    const label = entry?.phases[0]?.label;
    fx.quote = label
      ? { text: getLanguage() === 'zh' ? label.zh : label.en, until: this.worldTime + 2.5 }
      : null;
    this.spawnShockwave(boss.x, boss.y, 130, entry?.accentColor ?? '#fde047', 0.55, 7);
    return 'phase pulse fired';
  }

  /** DEV staging: grant consumables (screenshot/QA hooks). */
  public devGrantConsumable(itemId: string, count = 1): string {
    const res = grantLootItem(this.inventoryState(), { kind: 'consumable', id: itemId, count });
    if (!res.granted) return 'failed (unknown id)';
    this.commitInventory(res.state);
    return `consumable ${itemId} ×${count} → bag`;
  }

  /** DEV staging: grant a key item + mirror its story flag (screenshot/QA hooks). */
  public devGrantKeyItem(itemId: string): string {
    const res = grantLootItem(this.inventoryState(), { kind: 'key_item', id: itemId });
    if (!res.granted) return 'failed (unknown id or owned)';
    const flag = res.flagToWrite;
    if (flag && !this.meta.storyFlags.clues.includes(flag)) {
      this.commitInventory(res.state, {
        storyFlags: { ...this.meta.storyFlags, clues: [...this.meta.storyFlags.clues, flag].sort() },
      });
    } else {
      this.commitInventory(res.state);
    }
    return `key item ${itemId} granted`;
  }

  /** Run-scoped coalball profile (recomputed when anvil level / form change). */
  private refreshCatProfile(): void {
    const anvil = Math.max(0, Math.min(5, Math.floor(this.meta.catLevel ?? 0)));
    this.catRun.profile = catProfile(this.catRun.form, anvil, this.catRun.level);
  }

  /** Start-of-run cat state: anvil startLevelBonus + base form. */
  private resetCatRun(): void {
    const anvil = Math.max(0, Math.min(5, Math.floor(this.meta.catLevel ?? 0)));
    const startLevel = catProfile('cat_base', anvil, 1).startLevel;
    this.catRun = { level: startLevel, xp: 0, form: 'cat_base', profile: catProfile('cat_base', anvil, startLevel) };
    this.catCritEnergyCd = 0;
    this.catBubbleArmed = false;
    this.catBubbleCd = 0;
    this.catOverflowGuardArmed = false;
  }

  /** Cat xp on kills; level-ups re-check the evolution tier (3 / 6). */
  private grantCatXp(base: number): void {
    const before = this.catRun.profile;
    this.catRun.xp += base * before.xpMult;
    let leveled = false;
    while (this.catRun.xp >= catXpForLevel(this.catRun.level)) {
      this.catRun.xp -= catXpForLevel(this.catRun.level);
      this.catRun.level++;
      leveled = true;
    }
    if (!leveled) return;
    this.refreshCatProfile();
    if (this.catRun.profile.tier > before.tier) {
      // Evolution: auto-resolve the form from the run's build tags
      // (crit → status → shield → summon tie order; docs §6). Zero-tag runs
      // keep the base form.
      const weights = this.build.ownedTagWeights();
      const hasTags = Object.values(weights).some((v) => (v ?? 0) > 0);
      if (hasTags) this.catRun.form = resolveCatFormFromTags(weights);
      this.refreshCatProfile();
      const name = getLanguage() === 'zh'
        ? `煤球进化 · ${this.catRun.profile.formName.zh}`
        : `Evolution · ${this.catRun.profile.formName.en}`;
      this.showBanner(name, getLanguage() === 'zh' ? '形态已随构筑觉醒' : 'The form awakens to your build', 2.6);
      this.spawnShockwave(this.player.x, this.player.y, 72, this.catRun.profile.accent, 0.45, 4);
      this.spawnBurst(this.player.x, this.player.y, this.catRun.profile.accent, 24, 150);
      this.cutsceneFx({ shake: 6, flash: true });
    }
    this.emitHud();
  }

  /** Cat form effects of the CURRENT tier (tier3 + tier6 stacked). */
  private catEffects(): CatFormEffect[] {
    return this.catRun.profile.effects;
  }

  public triggerSkill() {
    if (this.isPaused || this.mode === 'TITLE_MENU') return;
    if (this.player.dashCooldown > 0 || this.player.dashTimer > 0) return;
    // V1-D: 圣所英雄台二选一 —— 分支 B 走数据驱动的 castAdvancedSkill，
    // 分支 A 保持 legacy per-hero 行为（resolveHeroSkill absent → A）。
    const branchSkill = resolveHeroSkill(this.meta.selectedHero, this.meta.heroSkillChoice?.[this.meta.selectedHero]);
    if (isAdvancedMechanic(branchSkill.mechanic)) {
      this.castAdvancedSkill(branchSkill);
    } else {
      this.tryDash();
    }
    gameBus.emit('skill:cast', { heroId: this.meta.selectedHero });
    // M2 on_skill_cast: soul_lantern / echo_sigil / eclipse_idol
    this.runBuildEffects(this.build.onSkillCast(), { x: this.player.x, y: this.player.y });
    // 灵火猫 skill_phantom: casting summons a phantom for `duration` seconds.
    const phantom = this.catEffects().find((fx): fx is Extract<CatFormEffect, { kind: 'skill_phantom' }> => fx.kind === 'skill_phantom');
    if (phantom) {
      this.build.setPhantomCount(Math.min(3, this.build.dynamicDamageBonus() / 0.12 + 1));
      this.player.phantomTimer = Math.max(this.player.phantomTimer, phantom.duration);
      this.spawnBurst(this.player.x, this.player.y - 10, '#fb923c', 10, 90);
    }
  }

  public refreshLanguage() {
    this.emitHud();
  }

  private loadHub(targetMode: 'TITLE_MENU' | 'HUB') {
    this.mode = targetMode;
    this.floor = buildHubWorld();
    this.clearDynamicEntities();
    this.hubGateCooldown = 0.6;

    // V1-Tier1: 圣殿大厅 4 位常驻精绘剧情 NPC（仅 HUB；标题画面不摆放）。
    // 坐标经过实测几何校验（HUB_NPC_REGISTRY 注释）：距全部可交互设施
    // ≥ 80 世界单位，[E] 零遮挡；仅轻量对白，不进 cutscene。
    if (targetMode === 'HUB') {
      for (const hub of Object.values(HUB_NPC_REGISTRY)) {
        this.spawnNpc(hub.id, hub.x, hub.y);
      }
    }

    const stats = computePlayerStats(this.meta); // hub: no build bonuses
    const starter = WEAPON_MAP[this.meta.equippedStarter] || WEAPON_MAP.rusty_revolver;
    const heroSec = WEAPON_MAP[stats.hero.secondaryWeaponId] || WEAPON_MAP.butchers_knife;
    const secondary =
      heroSec.id === starter.id
        ? starter.id === 'butchers_knife'
          ? WEAPON_MAP.rusty_revolver
          : WEAPON_MAP.butchers_knife
        : heroSec;

    this.player.x = this.floor.spawnX;
    this.player.y = this.floor.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.moveBlend = 0;
    this.player.recoil = 0;
    this.player.pumpTimer = 0;
    this.player.meleeSwingTimer = 0;
    this.player.hasteTimer = 0;
    this.player.hasteSpeedMult = 1.38;
    this.player.hasteFireMult = 1.45;
    this.player.skillAnimTimer = 0;
    this.player.facing = 1;
    this.player.aimAngle = 0;
    this.player.hp = stats.maxHp;
    this.player.maxHp = stats.maxHp;
    this.player.shield = stats.maxShield;
    this.player.maxShield = stats.maxShield;
    this.player.energy = stats.maxEnergy;
    this.player.maxEnergy = stats.maxEnergy;
    this.player.dashCooldown = 0;
    this.player.dashMaxCooldown = stats.dashCooldown;
    this.player.weapons = [starter, secondary];
    this.player.activeWeaponIdx = 0;

    this.pet.x = this.player.x + 42;
    this.pet.y = this.player.y + 4;
    this.pet.facing = -1;
    this.camX = 9.5 * TILE_SIZE;
    this.camY = 7.25 * TILE_SIZE;

    if (targetMode === 'HUB') {
      this.showBanner(t('banner.hubTitle'), t('banner.hubSubtitle'), 2.6);
    } else {
      this.bannerText = null;
      this.bannerSubtext = null;
    }
    this.emitHud();
  }

  private loadDungeonFloor(index: number) {
    this.floorIndex = index;
    this.floor = generateDungeonFloor(index, this.meta.unlockedWeapons);
    this.clearDynamicEntities();
    this.bossIntro = null;
    this.bossIntroTimer = 0;
    audio.setMusicTrack('dungeon');

    gameBus.emit('floor:entered', {
      floorId: this.floorIdOf(index),
      act: Math.floor(index / 3) + 1,
    });
    // M2 on_floor_enter: relic_compass reveals portal/treasure/boss rooms
    this.runBuildEffects(this.build.onFloorEnter(), { x: this.floor.spawnX, y: this.floor.spawnY });

    this.player.x = this.floor.spawnX;
    this.player.y = this.floor.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.moveBlend = 0;
    this.player.recoil = 0;
    this.player.pumpTimer = 0;
    this.player.meleeSwingTimer = 0;
    this.player.shield = this.player.maxShield;
    this.pet.x = this.player.x - 24;
    this.pet.y = this.player.y + 8;
    this.camX = this.player.x;
    this.camY = this.player.y;

    if (index > this.meta.bestFloorIndex) {
      const updated: MetaProgress = {
        ...this.meta,
        bestFloorIndex: index,
        bestFloor: this.floor.stageLabel,
      };
      this.meta = updated;
      this.callbacks.onMetaUpdate(updated);
    }

    this.showBanner(
      tf('banner.floorTitle', { floor: this.floor.stageLabel }),
      tBiome(this.floor.biome.id).name,
      2.5
    );
    this.emitHud();
  }

  private clearDynamicEntities() {
    this.enemies = [];
    this.projectiles = [];
    this.hazards = [];
    this.particles = [];
    this.floatingTexts = [];
    this.slashArcs = [];
    this.afterImages = [];
    this.dashWakes = [];
    this.dashGhostTimer = 0;
    this.lasers = [];
    this.muzzleFlashes = [];
    this.casings = [];
    this.bossFx.clear();
    this.impactFlashes = [];
    this.shockwaves = [];
    this.lockedTarget = null;
    this.frostVerdictHits.clear();
    this.poisonAmpStacks.clear();
    this.bossPatterns.clear();
    this.bossCatalogByKey.clear();
    // M5-B: 环境词条跟随楼层重置（非战役层一律关闭；战役层由
    // loadCampaignSegment 在 clear 之后重新落地）。
    this.envModifier = null;
    this.envSurgeMult = 1;
    this.envElapsedMs = 0;
    this.envMistAcc = 0;
  }

  /** M5-B 黑曜堡余烬灼地：每间战斗房确定性布点（seed = act/seg/room）。 */
  private spawnEmberZones(): void {
    const def = this.envModifier;
    if (!def || def.kind !== 'ember_ground') return;
    for (const room of this.floor.rooms) {
      if (room.type !== 'combat' || room.hidden) continue;
      const spots = emberZoneLayout(
        (this.campaignAct ?? 1) * 1000 + (this.campaignSegment ?? 1) * 100 + room.id,
        { x: room.tx * TILE_SIZE, y: room.ty * TILE_SIZE, w: room.tw * TILE_SIZE, h: room.th * TILE_SIZE },
        def,
      );
      for (const spot of spots) {
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'ember',
          x: spot.x,
          y: spot.y,
          radius: spot.radius,
          timer: emberCycleSec(def) - spot.phaseOffsetSec,
          maxTimer: emberCycleSec(def),
          damage: def.emberTickDamage,
          tickTimer: 0,
          fromPlayer: false,
          phaseOffsetSec: spot.phaseOffsetSec,
        });
      }
    }
  }

  /**
   * M5-B 霜窟寒潮：推进相位时钟 + 刷新本帧速度乘数；激活期生成冰雾粒子
   * （围绕相机视口，慢速下沉，视觉提示玩家当前处于减速窗口）。
   */
  private updateEnvModifier(dt: number): void {
    this.envSurgeMult = 1;
    const def = this.envModifier;
    if (!def) return;
    this.envElapsedMs += dt * 1000;
    if (def.kind !== 'frost_chill') return;
    const surge = frostSurgeAt(this.envElapsedMs, def);
    this.envSurgeMult = surge.speedMult;
    if (!surge.surging) return;
    this.envMistAcc += dt * def.mistParticlesPerSecond;
    const zoom = this.getActiveZoom();
    const halfW = this.canvas.clientWidth / zoom / 2;
    const halfH = this.canvas.clientHeight / zoom / 2;
    while (this.envMistAcc >= 1) {
      this.envMistAcc -= 1;
      this.particles.push({
        x: this.camX + (Math.random() - 0.5) * halfW * 1.8,
        y: this.camY + (Math.random() - 0.5) * halfH * 1.8,
        vx: (Math.random() - 0.5) * 14,
        vy: 6 + Math.random() * 14,
        size: 2 + Math.random() * 2.5,
        color: Math.random() < 0.5 ? '#e0f2fe' : '#bae6fd',
        life: 1.4,
        maxLife: 1.4,
        fade: true,
      });
    }
  }

  private showBanner(title: string, subtitle: string, duration: number = 2.4) {
    this.bannerText = title;
    this.bannerSubtext = subtitle;
    this.bannerTimer = duration;
  }

  private handleResize() {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';

    // Half-res smooth 32-bit dynamic lightmap buffer
    this.lightCanvas.width = Math.max(2, Math.floor(w * 0.5));
    this.lightCanvas.height = Math.max(2, Math.floor(h * 0.5));
    this.zoom = w < 900 ? 1.55 : 1.9;
  }

  private getActiveZoom(): number {
    // V1-Live-Stage: 演剧推镜因子（舞台激活时 1.30/1.36×，收演回弹 1.0）。
    if (this.stageZoom !== 1.0) {
      if (this.floor?.isHub) {
        const cw = Math.max(320, this.canvas.clientWidth);
        const ch = Math.max(240, this.canvas.clientHeight);
        const fitW = cw / (17.8 * TILE_SIZE);
        const fitH = ch / (11.4 * TILE_SIZE);
        return Math.max(0.85, Math.min(2.35, Math.min(fitW, fitH))) * this.stageZoom;
      }
      return this.zoom * this.stageZoom;
    }
    if (this.floor?.isHub) {
      const cw = Math.max(320, this.canvas.clientWidth);
      const ch = Math.max(240, this.canvas.clientHeight);
      // Auto-fit the entire 17x11 tile Sanctuary Hub hall cleanly into one viewport (README Screenshot 3!)
      const fitW = cw / (17.8 * TILE_SIZE);
      const fitH = ch / (11.4 * TILE_SIZE);
      return Math.max(0.85, Math.min(2.35, Math.min(fitW, fitH)));
    }
    return this.zoom;
  }

  private handleBlur() {
    this.heldKeys.clear();
    this.mouseDown = false;
    this.padFire = false;
    audio.setPaused(true);
  }

  private handleKeyDown(e: KeyboardEvent) {
    audio.unlock();
    setInputMode('keyboard'); // M5-A: any key/mouse action flips hints to keyboard
    const code = e.code;

    if (code === 'Escape') {
      if (this.mode === 'PLAYING' || this.mode === 'HUB') {
        this.callbacks.onTogglePause();
      }
      return;
    }

    if (code === 'KeyM' && this.mode === 'PLAYING' && !this.isPaused) {
      e.preventDefault();
      this.callbacks.onToggleMap();
      return;
    }

    // V1-B: [I] toggles the bag/equipment modal (named 'inventory' pause;
    // close also goes through InventoryModal's onClose → closeInventory()).
    if (code === 'KeyI' && (this.mode === 'PLAYING' || this.mode === 'HUB')) {
      e.preventDefault();
      if (this.pauseReasons.has('inventory')) {
        this.closeInventory();
      } else if (!this.isPaused) {
        this.openInventory();
      }
      return;
    }

    // V1-B: [B] opens the daily challenge board (sanctuary only, Act 03 gate).
    if (code === 'KeyB' && this.mode === 'HUB' && !this.isPaused && this.dailyUnlocked) {
      e.preventDefault();
      audio.uiClick();
      this.callbacks.onOpenModal('daily');
      return;
    }

    if (this.isPaused || this.mode === 'TITLE_MENU') return;

    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (!this.heldKeys.has(code)) {
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.tryDash();
      } else if (code === 'KeyE') {
        this.handleInteract();
      } else if (code === 'KeyQ') {
        this.swapWeapon();
      } else if (code === 'Digit1') {
        this.swapWeapon(0);
      } else if (code === 'Digit2') {
        this.swapWeapon(1);
      } else if (code === 'Tab') {
        this.toggleAutoAim();
      }
    }
    this.heldKeys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.heldKeys.delete(e.code);
    // V1-hotfix（试玩 P0）：HUD 按钮点击后残留焦点时，战斗中按空格冲刺
    // / 回车的 keyup 会被浏览器当成对那个 <button> 的点击（误暂停/
    // 误返回大厅）。PLAYING 未暂停时对 Space/Enter keyup preventDefault。
    if (this.mode === 'PLAYING' && !this.isPaused && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
    }
  }

  /**
   * V1-E: Gamepad bridge — polls the first connected pad every unpaused frame
   * and mirrors it onto the existing keyboard/mouse pathways, so the vol-1
   * full loop (hub walk · oath stone · boss-rush door · daily board · combat ·
   * dash · swap · auto-aim · pause · map) is playable pad-only:
   *   左摇杆/十字键 → WASD；右摇杆 → aim；RT → fire；A → interact(E)；
   *   B → dash(Space)；Y → 背包(I)；LB/RB → weapon slot 1/2；
   *   X → PLAYING swap(Q) / HUB daily board(B)；Start → pause(Esc)；
   *   Select → auto-aim(Tab)。暂停时引擎不轮询 — 弹窗由 React 侧自管导航，
   *   恢复后边沿缓存自然对齐（按下发生在暂停期间不会误触发）。
   */
  private pollGamepad(): void {
    const pads = typeof navigator !== 'undefined' ? navigator.getGamepads?.() : null;
    const pad = pads ? Array.from(pads).find((p) => p && p.connected) : null;
    const pressed = new Set<number>();
    let mvX = 0;
    let mvY = 0;
    if (pad) {
      const moveDz = 0.3;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      const len = Math.hypot(ax, ay);
      if (len > moveDz) {
        mvX = ax / Math.max(1, len);
        mvY = ay / Math.max(1, len);
      }
      pad.buttons.forEach((b, i) => {
        if (b && (b.pressed || (b.value ?? 0) > 0.5)) pressed.add(i);
      });
      // M5-A: any pad input (button/stick/dpad) flips hints to gamepad.
      const aax0 = pad.axes[2] ?? 0;
      const aay0 = pad.axes[3] ?? 0;
      if (pressed.size > 0 || len > moveDz || Math.hypot(aax0, aay0) > 0.45) {
        setInputMode('gamepad');
      }
      if (pressed.has(12)) mvY = -1; // dpad up
      if (pressed.has(13)) mvY = 1; // dpad down
      if (pressed.has(14)) mvX = -1; // dpad left
      if (pressed.has(15)) mvX = 1; // dpad right

      const aax = pad.axes[2] ?? 0;
      const aay = pad.axes[3] ?? 0;
      this.padAimAngle = Math.hypot(aax, aay) > 0.45 ? Math.atan2(aay, aax) : null;
      this.padFire = (this.mode === 'PLAYING' || this.mode === 'HUB') && pressed.has(7); // RT only
      if (pressed.size > 0) audio.unlock();
    } else {
      this.padAimAngle = null;
      this.padFire = false;
    }

    // Movement: synthesize WASD into heldKeys (unions with the real keyboard;
    // dash direction and all movement readers pick it up for free).
    const want = new Set<string>();
    if (mvX < -0.01) want.add('KeyA');
    if (mvX > 0.01) want.add('KeyD');
    if (mvY < -0.01) want.add('KeyW');
    if (mvY > 0.01) want.add('KeyS');
    for (const k of this.padMoveKeys) {
      if (!want.has(k)) {
        this.heldKeys.delete(k);
        this.padMoveKeys.delete(k);
      }
    }
    for (const k of want) {
      if (!this.padMoveKeys.has(k)) {
        this.heldKeys.add(k);
        this.padMoveKeys.add(k);
      }
    }

    // Button press edges → the exact same handlers the keyboard uses.
    const canAct = !this.isPaused && (this.mode === 'PLAYING' || this.mode === 'HUB');
    const edge = (i: number) => pressed.has(i) && !this.padPrevButtons.has(i);
    if (canAct) {
      if (edge(0)) this.handleInteract(); // A — 圣像/誓约碑/Boss Rush 门/NPC
      if (edge(1)) this.tryDash(); // B
      if (edge(3)) this.openInventory(); // Y — 背包/装备（I 同款）
      if (edge(4)) this.swapWeapon(0); // LB
      if (edge(5)) this.swapWeapon(1); // RB
      if (edge(2)) {
        if (this.mode === 'HUB') {
          if (this.dailyUnlocked) {
            audio.uiClick();
            this.callbacks.onOpenModal('daily');
          }
        } else {
          this.swapWeapon(); // X — quick swap (Q)
        }
      }
      if (edge(9)) this.callbacks.onTogglePause(); // Start
      if (edge(8)) this.toggleAutoAim(); // Select — auto-aim toggle (Tab 同款)
    }
    this.padPrevButtons = pressed;
  }

  private handleMouseMove(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
  }

  private handleMouseDown(e: MouseEvent) {
    audio.unlock();
    setInputMode('keyboard');
    if (e.button === 0 && !this.isPaused && this.mode !== 'TITLE_MENU') {
      this.mouseDown = true;
    }
  }

  private handleMouseUp(e: MouseEvent) {
    if (e.button === 0) {
      this.mouseDown = false;
    }
  }

  private handleWheel() {
    setInputMode('keyboard');
    if (!this.isPaused && this.mode !== 'TITLE_MENU') {
      this.swapWeapon();
    }
  }

  private tryDash() {
    if (this.player.dashCooldown > 0 || this.player.dashTimer > 0) return;
    const stats = this.runStats();
    const hero = stats.hero;

    let dx = 0;
    let dy = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) dy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) dy += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) dx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.player.aimAngle);
      dy = Math.sin(this.player.aimAngle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    this.player.dashCooldown = this.player.dashMaxCooldown;
    this.player.skillAnimTimer = 0.42;

    switch (hero.id) {
      case 'iron_knight': {
        // PHANTOM DASH: High-speed invulnerable dodge burst with spectral cyan afterimages
        this.player.dashDx = dx;
        this.player.dashDy = dy;
        this.player.dashTimer = 0.2;
        this.player.iFrames = Math.max(this.player.iFrames, 0.26);
        audio.dash();
        this.spawnBurst(this.player.x, this.player.y + 8, '#38bdf8', 12, 110);
        break;
      }

      case 'blitz_striker': {
        // HASTE BLITZ (Tidus-inspired): Chrono-dash + 3.2s Haste (+38% speed, +45% fire rate)
        this.player.dashDx = dx;
        this.player.dashDy = dy;
        this.player.dashTimer = 0.16;
        this.player.iFrames = Math.max(this.player.iFrames, 0.22);
        this.player.hasteTimer = 3.2;
        // V1-D: branch-A haste potency pinned (branch B may have changed it last cast)
        this.player.hasteSpeedMult = 1.38;
        this.player.hasteFireMult = 1.45;
        audio.dash();
        audio.pickupWeapon();
        this.spawnShockwave(this.player.x, this.player.y, 58, '#38bdf8', 0.28, 3);
        this.spawnBurst(this.player.x, this.player.y, '#fde047', 16, 130);
        this.addFloatingText(this.player.x, this.player.y - 26, 'HASTE BLITZ!', '#38bdf8', 1.0);
        break;
      }

      case 'aeon_summoner': {
        // VALEFOR NOVA (Yuna-inspired): Clears enemy bullets, restores +2 Shield & +25 Energy, launches 6 homing celestial rays
        this.player.iFrames = Math.max(this.player.iFrames, 0.32);
        this.player.shield = Math.min(this.player.maxShield, this.player.shield + 2);
        this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + 25);
        this.player.shieldRegenTimer = 0;

        const clearR = 135;
        this.projectiles = this.projectiles.filter((pr) => {
          if (pr.fromPlayer) return true;
          if (Math.hypot(pr.x - this.player.x, pr.y - this.player.y) <= clearR) {
            this.spawnBurst(pr.x, pr.y, '#67e8f9', 3, 55);
            return false;
          }
          return true;
        });

        const boltDmg = Math.round(14 * stats.damageMult);
        for (let i = 0; i < 6; i++) {
          const ang = this.player.aimAngle + ((i - 2.5) * Math.PI) / 3.2;
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: true,
            kind: 'homing',
            x: this.player.x + Math.cos(ang) * 14,
            y: this.player.y + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 320,
            vy: Math.sin(ang) * 320,
            radius: 5,
            damage: boltDmg,
            crit: false,
            color: '#22d3ee',
            coreColor: '#ecfeff',
            life: 1.85,
            maxLife: 1.85,
            pierceLeft: 0,
            blastRadius: 0,
            homing: true,
            hitIds: new Set(),
          });
        }

        audio.roomClear();
        this.spawnShockwave(this.player.x, this.player.y, clearR, '#22d3ee', 0.36, 4);
        this.spawnShockwave(this.player.x, this.player.y, 70, '#fef08a', 0.28, 3);
        this.spawnBurst(this.player.x, this.player.y, '#67e8f9', 22, 145);
        this.addFloatingText(this.player.x, this.player.y - 26, 'VALEFOR NOVA!', '#67e8f9', 1.05);
        break;
      }

      case 'crimson_ronin': {
        // DRAGON FANG (Auron-inspired): Seismic 360° crimson shockwave crushing enemies, erasing bullets & granting super-armor
        const slamR = 128;
        this.player.iFrames = Math.max(this.player.iFrames, 0.42);
        this.shakeMag = Math.max(this.shakeMag, 9.5);

        this.projectiles = this.projectiles.filter((pr) => {
          if (pr.fromPlayer) return true;
          if (Math.hypot(pr.x - this.player.x, pr.y - this.player.y) <= slamR) {
            this.spawnBurst(pr.x, pr.y, '#f87171', 3, 60);
            return false;
          }
          return true;
        });

        const slamDmg = Math.round(28 * stats.damageMult);
        for (const e of this.enemies) {
          const dist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
          if (dist <= slamR + e.radius) {
            const ang = Math.atan2(e.y - this.player.y, e.x - this.player.x);
            this.damageEnemy(e, slamDmg, true, Math.cos(ang) * 240, Math.sin(ang) * 240);
            e.slowTimer = Math.max(e.slowTimer, 1.4);
          }
        }
        // Also rattle training dummy / destructibles inside blast radius!
        for (const prop of this.floor.props) {
          if ((prop.destructible || prop.isDummy) && Math.hypot(prop.x - this.player.x, prop.y - this.player.y) <= slamR) {
            prop.hitFlash = 0.16;
            if (prop.isDummy) {
              this.addFloatingText(prop.x, prop.y - 24, `${slamDmg}!`, '#f87171', 1.15);
              this.spawnBurst(prop.x, prop.y - 4, '#f87171', 8, 95);
            }
          }
        }

        audio.explosion();
        this.spawnShockwave(this.player.x, this.player.y, slamR, '#ef4444', 0.34, 5);
        this.spawnShockwave(this.player.x, this.player.y, slamR * 0.62, '#fb923c', 0.25, 3);
        this.spawnBurst(this.player.x, this.player.y + 6, '#f87171', 26, 170);
        this.addFloatingText(this.player.x, this.player.y - 28, 'DRAGON FANG!', '#f87171', 1.1);
        break;
      }

      case 'void_arcanist': {
        // TRI-ELEMENT FURY (Lulu-inspired): Unleashes 9 homing Fire, Frost, and Lightning orbs in a starburst
        this.player.iFrames = Math.max(this.player.iFrames, 0.22);
        const orbDmg = Math.round(13 * stats.damageMult);
        const elements: Array<{ kind: 'rocket' | 'cryo' | 'homing'; color: string; core: string; pierce: number; blast: number }> = [
          { kind: 'rocket', color: '#f97316', core: '#fef08a', pierce: 0, blast: 42 },
          { kind: 'cryo', color: '#38bdf8', core: '#e0f2fe', pierce: 1, blast: 0 },
          { kind: 'homing', color: '#c084fc', core: '#f3e8ff', pierce: 1, blast: 0 },
        ];

        for (let i = 0; i < 9; i++) {
          const el = elements[i % 3];
          const ang = this.player.aimAngle + (i * Math.PI * 2) / 9;
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: true,
            kind: el.kind,
            x: this.player.x + Math.cos(ang) * 14,
            y: this.player.y + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 330,
            vy: Math.sin(ang) * 330,
            radius: 5,
            damage: orbDmg,
            crit: i % 3 === 2,
            color: el.color,
            coreColor: el.core,
            life: 1.75,
            maxLife: 1.75,
            pierceLeft: el.pierce,
            blastRadius: el.blast,
            homing: true,
            hitIds: new Set(),
          });
        }

        audio.shoot('homing');
        this.spawnShockwave(this.player.x, this.player.y, 76, '#c084fc', 0.3, 3.5);
        this.spawnBurst(this.player.x, this.player.y, '#c084fc', 18, 130);
        this.addFloatingText(this.player.x, this.player.y - 26, 'TRI-ELEMENT FURY!', '#d8b4fe', 1.05);
        break;
      }

      case 'al_bhed_tinker': {
        // AL BHED MIX (Rikku-inspired): Agile evasive backstep hop + 3 elemental alchemical shock-bombs!
        this.player.dashDx = -Math.cos(this.player.aimAngle);
        this.player.dashDy = -Math.sin(this.player.aimAngle);
        this.player.dashTimer = 0.14;
        this.player.iFrames = Math.max(this.player.iFrames, 0.24);

        const bombDmg = Math.round(20 * stats.damageMult);
        const mixSpecs: Array<{ kind: 'rocket' | 'cryo' | 'poison'; color: string; core: string; spread: number }> = [
          { kind: 'rocket', color: '#f97316', core: '#fef08a', spread: 0 },
          { kind: 'cryo', color: '#38bdf8', core: '#e0f2fe', spread: -0.26 },
          { kind: 'poison', color: '#4ade80', core: '#bbf7d0', spread: 0.26 },
        ];

        for (const m of mixSpecs) {
          const ang = this.player.aimAngle + m.spread;
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: true,
            kind: m.kind,
            x: this.player.x + Math.cos(ang) * 12,
            y: this.player.y + Math.sin(ang) * 12,
            vx: Math.cos(ang) * 355,
            vy: Math.sin(ang) * 355,
            radius: 6,
            damage: bombDmg,
            crit: false,
            color: m.color,
            coreColor: m.core,
            life: 1.1,
            maxLife: 1.1,
            pierceLeft: 0,
            blastRadius: 62,
            hitIds: new Set(),
          });
        }

        // Also drop a corrosive poison trap right where she leaped from
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'poison',
          x: this.player.x,
          y: this.player.y,
          radius: 44,
          timer: 4.0,
          maxTimer: 4.0,
          damage: Math.max(4, Math.round(5 * stats.damageMult)),
          tickTimer: 0.2,
          fromPlayer: true,
        });

        audio.dash();
        audio.shoot('rocket');
        this.spawnShockwave(this.player.x, this.player.y, 52, '#4ade80', 0.26, 3);
        this.spawnBurst(this.player.x, this.player.y, '#4ade80', 14, 120);
        this.addFloatingText(this.player.x, this.player.y - 26, 'AL BHED MIX!', '#4ade80', 1.0);
        break;
      }
    }

    // M2: skillPower amplifies the dash window (docs §2.1 skillPower row)
    const sp = this.build.stats.skillPowerMult;
    if (sp !== 1) {
      this.player.dashTimer *= sp;
      this.player.skillAnimTimer *= sp;
    }
    this.emitHud();
  }

  /**
   * V1-D: 分支 B（进阶主动技）统一执行器 — 数据驱动的单一 switch，
   * 参数读 `skill.params`（heroes/skillBranches.ts），引擎不加 per-hero 常量。
   * 冷却已由 computePlayerStats（分支 cooldown）折进 dashMaxCooldown。
   */
  private castAdvancedSkill(skill: HeroSkillBranchDef) {
    const stats = this.runStats();
    const p = this.player;
    const zh = getLanguage() === 'zh';
    const P = skill.params;

    // 位移/朝向与 tryDash 同源：无输入时朝准星。
    let dx = 0;
    let dy = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) dy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) dy += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) dx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) dx += 1;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(p.aimAngle);
      dy = Math.sin(p.aimAngle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    p.dashCooldown = p.dashMaxCooldown;
    p.skillAnimTimer = 0.42;
    audio.dash();

    switch (skill.mechanic) {
      case 'bulwark_aegis': {
        // 铁骑士·磐壁圣盾：原地举盾 —— +护盾 +无敌 +清弹 +震波
        p.iFrames = Math.max(p.iFrames, P.iframes ?? 0.4);
        p.shield = Math.min(p.maxShield, p.shield + (P.shieldGain ?? 2));
        p.shieldRegenTimer = 0;
        const clearR = P.clearRadius ?? 110;
        this.projectiles = this.projectiles.filter((pr) => {
          if (pr.fromPlayer) return true;
          if (Math.hypot(pr.x - p.x, pr.y - p.y) <= clearR) {
            this.spawnBurst(pr.x, pr.y, '#fde68a', 3, 60);
            return false;
          }
          return true;
        });
        const slamDmg = Math.round((P.shockwaveDamage ?? 12) * stats.damageMult);
        for (const e of this.enemies) {
          if (e.entityClass === 'npc') continue;
          const dist = Math.hypot(e.x - p.x, e.y - p.y);
          if (dist <= (P.shockwaveRadius ?? 88) + e.radius) {
            const ang = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, slamDmg, true, Math.cos(ang) * 220, Math.sin(ang) * 220);
          }
        }
        this.spawnShockwave(p.x, p.y, P.shockwaveRadius ?? 88, '#fde047', 0.32, 4);
        this.spawnBurst(p.x, p.y, '#f59e0b', 20, 130);
        this.addFloatingText(p.x, p.y - 26, zh ? '磐壁圣盾！' : 'AEGIS BULWARK!', '#fde047', 1.05);
        break;
      }

      case 'overdrive_rush': {
        // 闪电突击手·极限超频：更短更猛的极速窗口
        p.dashDx = dx;
        p.dashDy = dy;
        p.dashTimer = P.dashTime ?? 0.14;
        p.iFrames = Math.max(p.iFrames, P.iframes ?? 0.2);
        p.hasteTimer = P.hasteSeconds ?? 2.6;
        p.hasteSpeedMult = P.hasteSpeedMult ?? 1.55;
        p.hasteFireMult = P.hasteFireMult ?? 1.7;
        audio.pickupWeapon();
        this.spawnShockwave(p.x, p.y, 62, '#f43f5e', 0.26, 3);
        this.spawnBurst(p.x, p.y, '#fb7185', 18, 140);
        this.addFloatingText(p.x, p.y - 26, zh ? '极限超频！' : 'OVERDRIVE RUSH!', '#f43f5e', 1.0);
        break;
      }

      case 'grand_aeon': {
        // 唤灵召唤师·大祈唤裂空：更大清弹 + 更多穿透灵光
        p.iFrames = Math.max(p.iFrames, P.iframes ?? 0.34);
        p.shield = Math.min(p.maxShield, p.shield + (P.shieldGain ?? 3));
        p.energy = Math.min(p.maxEnergy, p.energy + (P.energyGain ?? 40));
        p.shieldRegenTimer = 0;
        const clearR = P.clearRadius ?? 180;
        this.projectiles = this.projectiles.filter((pr) => {
          if (pr.fromPlayer) return true;
          if (Math.hypot(pr.x - p.x, pr.y - p.y) <= clearR) {
            this.spawnBurst(pr.x, pr.y, '#67e8f9', 3, 55);
            return false;
          }
          return true;
        });
        const rayDmg = Math.round((P.rayDamage ?? 20) * stats.damageMult);
        const rays = P.rays ?? 10;
        for (let i = 0; i < rays; i++) {
          const ang = p.aimAngle + ((i - (rays - 1) / 2) * Math.PI) / 3.2;
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: true,
            kind: 'homing',
            x: p.x + Math.cos(ang) * 14,
            y: p.y + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 330,
            vy: Math.sin(ang) * 330,
            radius: 5,
            damage: rayDmg,
            crit: false,
            color: '#0ea5e9',
            coreColor: '#e0f2fe',
            life: 1.95,
            maxLife: 1.95,
            pierceLeft: P.rayPierce ?? 1,
            blastRadius: 0,
            homing: true,
            hitIds: new Set(),
          });
        }
        audio.roomClear();
        this.spawnShockwave(p.x, p.y, clearR, '#22d3ee', 0.36, 4);
        this.spawnShockwave(p.x, p.y, 78, '#fef08a', 0.28, 3);
        this.spawnBurst(p.x, p.y, '#67e8f9', 24, 150);
        this.addFloatingText(p.x, p.y - 26, zh ? '大祈唤·裂空！' : 'GRAND AEON REND!', '#67e8f9', 1.1);
        break;
      }

      case 'crimson_execution': {
        // 绯红浪人·绯红处刑：前冲突刺 + 落点重击
        p.dashDx = dx;
        p.dashDy = dy;
        p.dashTimer = P.dashTime ?? 0.24;
        p.iFrames = Math.max(p.iFrames, P.iframes ?? 0.35);
        this.shakeMag = Math.max(this.shakeMag, 10);
        const slamR = P.shockwaveRadius ?? 96;
        const slamDmg = Math.round((P.shockwaveDamage ?? 26) * stats.damageMult);
        for (const e of this.enemies) {
          if (e.entityClass === 'npc') continue;
          const dist = Math.hypot(e.x - p.x, e.y - p.y);
          if (dist <= slamR + e.radius) {
            const ang = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, slamDmg, true, Math.cos(ang) * 260, Math.sin(ang) * 260);
            e.slowTimer = Math.max(e.slowTimer, 1.2);
          }
        }
        // 清除路径弹幕（处刑突进无视弹幕）
        this.projectiles = this.projectiles.filter((pr) => {
          if (pr.fromPlayer) return true;
          if (Math.hypot(pr.x - p.x, pr.y - p.y) <= slamR) {
            this.spawnBurst(pr.x, pr.y, '#f87171', 3, 60);
            return false;
          }
          return true;
        });
        audio.explosion();
        this.spawnShockwave(p.x, p.y, slamR, '#ef4444', 0.36, 5);
        this.spawnShockwave(p.x, p.y, slamR * 0.6, '#fb923c', 0.26, 3);
        this.spawnBurst(p.x, p.y + 6, '#f87171', 26, 175);
        this.addFloatingText(p.x, p.y - 28, zh ? '绯红处刑！' : 'CRIMSON EXECUTION!', '#f87171', 1.1);
        break;
      }

      case 'void_singularity': {
        // 虚空奥术师·虚空奇点：穿透奥术弹环 + 原地缓速力场
        p.iFrames = Math.max(p.iFrames, P.iframes ?? 0.24);
        const orbDmg = Math.round((P.orbDamage ?? 16) * stats.damageMult);
        const orbs = P.orbs ?? 12;
        for (let i = 0; i < orbs; i++) {
          const ang = p.aimAngle + (i * Math.PI * 2) / orbs;
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: true,
            kind: 'homing',
            x: p.x + Math.cos(ang) * 14,
            y: p.y + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            radius: 5,
            damage: orbDmg,
            crit: false,
            color: '#7c3aed',
            coreColor: '#ddd6fe',
            life: 1.8,
            maxLife: 1.8,
            pierceLeft: P.orbPierce ?? 2,
            blastRadius: 0,
            homing: true,
            hitIds: new Set(),
          });
        }
        // 奇点缓速力场（瞬时施加 + 脉冲伤害；仅对敌人生效）
        const fieldR = P.slowFieldRadius ?? 92;
        const fieldSecs = P.slowFieldSeconds ?? 2.6;
        const pulseDmg = Math.round((P.shockwaveDamage ?? 10) * stats.damageMult);
        for (const e of this.enemies) {
          if (e.entityClass === 'npc') continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) <= fieldR + e.radius) {
            e.slowTimer = Math.max(e.slowTimer, fieldSecs);
            this.damageEnemy(e, pulseDmg, false, 0, 0);
            this.spawnBurst(e.x, e.y, '#a78bfa', 4, 70);
          }
        }
        audio.shoot('homing');
        this.spawnShockwave(p.x, p.y, fieldR, '#7c3aed', 0.4, 4);
        this.spawnBurst(p.x, p.y, '#c4b5fd', 22, 140);
        this.addFloatingText(p.x, p.y - 26, zh ? '虚空奇点！' : 'VOID SINGULARITY!', '#c4b5fd', 1.05);
        break;
      }

      case 'machina_overload': {
        // 机械调配师·机械过载：六向调合炸弹环 + 射速过载窗口
        const bombDmg = Math.round((P.bombDamage ?? 12) * stats.damageMult);
        const bombs = P.bombs ?? 6;
        const specs: Array<{ kind: 'rocket' | 'cryo' | 'poison'; color: string; core: string }> = [
          { kind: 'rocket', color: '#f97316', core: '#fef08a' },
          { kind: 'cryo', color: '#38bdf8', core: '#e0f2fe' },
          { kind: 'poison', color: '#4ade80', core: '#bbf7d0' },
        ];
        for (let i = 0; i < bombs; i++) {
          const m = specs[i % specs.length];
          const ang = (i * Math.PI * 2) / bombs;
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: true,
            kind: m.kind,
            x: p.x + Math.cos(ang) * 12,
            y: p.y + Math.sin(ang) * 12,
            vx: Math.cos(ang) * 350,
            vy: Math.sin(ang) * 350,
            radius: 6,
            damage: bombDmg,
            crit: false,
            color: m.color,
            coreColor: m.core,
            life: 1.1,
            maxLife: 1.1,
            pierceLeft: 0,
            blastRadius: 62,
            hitIds: new Set(),
          });
        }
        // 射速过载窗口（移速不增益，走 hasteFireMult 通道）
        p.hasteTimer = P.hasteSeconds ?? 1.8;
        p.hasteSpeedMult = P.hasteSpeedMult ?? 1.0;
        p.hasteFireMult = P.hasteFireMult ?? 1.35;
        audio.shoot('rocket');
        this.spawnShockwave(p.x, p.y, 58, '#4ade80', 0.28, 3);
        this.spawnBurst(p.x, p.y, '#4ade80', 18, 135);
        this.addFloatingText(p.x, p.y - 26, zh ? '机械过载！' : 'MACHINA OVERLOAD!', '#4ade80', 1.0);
        break;
      }

      default:
        // 未知 mechanic：安全回退为普通冲刺（不损失冷却帧）
        p.dashDx = dx;
        p.dashDy = dy;
        p.dashTimer = 0.2;
        p.iFrames = Math.max(p.iFrames, 0.26);
        break;
    }

    // M2: skillPower amplifies the skill window (same as tryDash)
    const sp = this.build.stats.skillPowerMult;
    if (sp !== 1) {
      p.dashTimer *= sp;
      p.skillAnimTimer *= sp;
    }
    this.emitHud();
  }

  private handleInteract() {
    // V1-B: 锈蚀开锁器 — [E] at a secret wall picks the lock (暗门/免费宝箱房).
    const wall = this.floor.props.find(
      (p) => p.type === 'secret_wall' && Math.hypot(p.x - this.player.x, p.y - this.player.y) < 76,
    );
    if (wall) {
      const cur = this.inventoryState();
      if ((cur.consumables['cons_rust_lockpick'] ?? 0) > 0) {
        const res = useConsumable(cur, 'cons_rust_lockpick');
        this.commitInventory(res.state);
        this.floor.props = this.floor.props.filter((p) => p.type !== 'secret_wall');
        audio.pickupGem();
        this.spawnBurst(wall.x, wall.y, '#fbbf24', 16, 120);
        this.showBanner('SECRET ROOM', this.lang2('锁已撬开 — 锈蚀开锁器断裂'), 2);
      } else {
        this.addFloatingText(
          this.player.x,
          this.player.y - 22,
          getLanguage() === 'zh' ? '需要锈蚀开锁器' : 'NEED LOCKPICK',
          '#f87171',
          1,
        );
      }
      return;
    }
    const prop = this.findNearestInteractProp();
    if (prop && prop.interactAction) {
      if (prop.interactAction === 'upgrades') {
        audio.uiClick();
        this.callbacks.onOpenModal('upgrades');
        return;
      }
      if (prop.interactAction === 'armory') {
        audio.uiClick();
        this.callbacks.onOpenModal('armory');
        return;
      }
      if (prop.interactAction === 'chronicle') {
        audio.uiClick();
        this.callbacks.onOpenModal('chronicle');
        return;
      }
      if (prop.interactAction === 'open_shrine') {
        this.openShrineAt(prop);
        return;
      }
      if (prop.interactAction === 'open_forge') {
        this.openForge();
        return;
      }
      if (prop.interactAction === 'enter_dungeon') {
        audio.uiClick();
        if (this.meta.unlockedBiomes.length > 1) {
          this.callbacks.onOpenModal('crypt_gate');
        } else {
          audio.roomClear();
          this.startNewRun(0, 0);
        }
        return;
      }
      // V1-D/V2-A: 圣所誓约碑 — 誓约 0–5 循环调档（通关第一卷解锁）
      if (prop.interactAction === 'cycle_oath') {
        this.cycleOathAtHub();
        return;
      }
      // V1-D: 圣所 Boss Rush 门 — 第一卷 10 Boss 连战（通关 Act 10 解锁）
      if (prop.interactAction === 'start_boss_rush') {
        if (!isBossRushVol1Unlocked(this.meta)) {
          audio.uiClick();
          this.addFloatingText(
            this.player.x,
            this.player.y - 44,
            getLanguage() === 'zh' ? '通关第一卷（Act 10）后开启' : 'CLEAR ACT 10 TO OPEN',
            '#94a3b8',
            1.5,
          );
          return;
        }
        audio.roomClear();
        this.startBossRush('vol1');
        return;
      }
      // V2-A: 圣所 Boss Rush 卷二门 — Act 11–20 10 霜窟 Boss 连战（通关 Act 20 解锁）
      if (prop.interactAction === 'start_boss_rush_vol2') {
        if (!isBossRushVol2Unlocked(this.meta)) {
          audio.uiClick();
          this.addFloatingText(
            this.player.x,
            this.player.y - 44,
            getLanguage() === 'zh' ? '通关第二卷（Act 20）后开启' : 'CLEAR ACT 20 TO OPEN',
            '#94a3b8',
            1.5,
          );
          return;
        }
        audio.roomClear();
        this.startBossRushVol2();
        return;
      }
      // V3-A: Boss Rush 卷三终极档门 — Act 21–29 9 Boss 连战（通关 Act 29 解锁）。
      // Act 30 段 3 的「终章试炼」门共用本入口（finaleTrial → 通关接尾声）。
      if (prop.interactAction === 'start_boss_rush_vol3') {
        if (!isBossRushVol3Unlocked(this.meta)) {
          audio.uiClick();
          this.addFloatingText(
            this.player.x,
            this.player.y - 44,
            getLanguage() === 'zh' ? '击败绯红霸主（Act 29）后开启' : 'DEFEAT THE CRIMSON OVERLORD (ACT 29) TO OPEN',
            '#94a3b8',
            1.5,
          );
          return;
        }
        audio.roomClear();
        const finaleTrial = this.campaignAct === 30 && this.campaignSegment === 3;
        this.startBossRush('vol3', { finaleTrial });
        return;
      }
      // V2-A: 隐藏门「霜镜裂隙」— 可选隐藏 Boss 战（act14：霜镜女妖白魇）
      if (prop.interactAction === 'enter_hidden_boss') {
        this.engageHiddenBoss(prop);
        return;
      }
      if (prop.interactAction === 'open_chest' && !prop.opened) {
        prop.opened = true;
        prop.type = 'chest_open';
        prop.interactAction = undefined;
        prop.label = undefined;
        audio.pickupWeapon();
        this.spawnBurst(prop.x, prop.y, '#fbbf24', 20, 140);
        const isBossChest = this.floor.rooms.find((r) => r.id === prop.roomId)?.type === 'boss';
        // M2: chests grant relics — boss chest guaranteed, treasure chest 45%
        if (this.mode === 'PLAYING' && (isBossChest || Math.random() < 0.45)) {
          const relic = this.build.grantRandomRelic();
          if (relic) {
            const loc = getLanguage() === 'zh' ? relic.name.zh : relic.name.en;
            gameBus.emit('relic:acquired', { id: relic.id, name: loc, rarity: relic.rarity });
            this.showBanner(getLanguage() === 'zh' ? '获得遗物' : 'RELIC ACQUIRED', loc, 3);
            this.applyBuildStats();
          }
        }
        const pool = WEAPONS.filter(
          (w) =>
            w.id !== this.player.weapons[0]?.id &&
            w.id !== this.player.weapons[1]?.id &&
            (this.meta.unlockedWeapons.includes(w.id) || w.rarity !== 'legendary' || this.floorIndex >= 4)
        );
        const dropW = pool[Math.floor(Math.random() * pool.length)] || WEAPONS[2];
        this.floor.pickups.push({
          id: this.nextPickupId++,
          type: 'weapon',
          x: prop.x,
          y: prop.y + 24,
          vx: (Math.random() - 0.5) * 40,
          vy: 45,
          value: 1,
          weaponId: dropW.id,
          bobOffset: 0,
          life: 99999,
        });
        // V1-Playtest-Fix: 宝箱稳定掉卷一装备（全拥有时退而掉背包武器）。
        if (this.mode === 'PLAYING' && !this.grantUnownedEquipmentDrop()) {
          this.grantBagWeaponDrop();
        }
        for (let i = 0; i < 4; i++) {
          this.spawnPickup('coin', prop.x, prop.y, 2);
        }
        return;
      }
      if (prop.interactAction === 'next_floor') {
        audio.roomClear();
        // V1-hotfix（试玩 P0）：出口门判定加固（routeExitDoor 纯函数接缝，
        // 单测覆盖）。只有健康战役局（campaignAct !== null && segment === 3）
        // 才许 completeCampaignAct → enterHub；segment 1/2 进下一段；
        // 一切异常/残留状态一律走普通 loadDungeonFloor / finishRun，
        // 绝不误回圣所。
        const route = routeExitDoor(this.campaignAct, this.campaignSegment, this.floorIndex, STAGES.length);
        if (route.kind === 'campaign_next_segment') {
          this.loadCampaignSegment(route.next);
        } else if (route.kind === 'campaign_complete_act') {
          this.completeCampaignAct();
        } else if (route.kind === 'dungeon_finish_run') {
          this.finishRun(true);
        } else {
          this.loadDungeonFloor(this.floorIndex + 1);
        }
        return;
      }
    }

    // E2 story npc: [E] near one triggers its cutscene via the bus (App wires
    // CutsceneDirector to 'cutscene:npc_interact')
    // V1-Tier1: 圣殿常驻 NPC 优先分流 —— 轻量双语对白（按第一卷通关进度
    // 分档），不进 cutscene、不暂停、零打断既有功能。
    const npc = this.findNearestNpc();
    if (npc && npc.npcId) {
      const hub = hubNpcDef(npc.npcId);
      if (hub) {
        npc.bubble = '!';
        npc.bubbleTimer = 0.8;
        const zh = getLanguage() === 'zh';
        const line = hubNpcLine(hub.id, {
          vol1Cleared: this.meta.clearedActs.filter((a) => a >= 1 && a <= 10).length,
          vol2Started: this.meta.clearedActs.some((a) => a >= 11),
        });
        gameBus.emit('hub:npc_talk', {
          npcId: hub.id,
          name: zh ? hub.name.zh : hub.name.en,
          zh: line.zh,
          en: line.en,
        });
        return;
      }
      const def = npcDef(npc.npcId);
      if (def) {
        npc.bubble = '!';
        npc.bubbleTimer = 0.8;
        gameBus.emit('cutscene:npc_interact', { npcId: def.id, scriptId: def.cutsceneId });
      }
      return;
    }

    const pickup = this.findNearestInteractPickup();
    if (!pickup) return;

    if (pickup.price && pickup.price > 0) {
      if (this.runCoins < pickup.price) {
        this.addFloatingText(this.player.x, this.player.y - 20, 'NEED COINS', '#f87171', 1);
        return;
      }
      this.runCoins -= pickup.price;
    }

    if (pickup.type === 'shop_heal') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + pickup.value);
      this.addFloatingText(this.player.x, this.player.y - 20, `+${pickup.value} HP`, '#4ade80', 1.1);
      audio.upgradeBuy();
      this.removePickup(pickup.id);
    } else if (pickup.type === 'shop_energy') {
      this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + pickup.value);
      this.addFloatingText(this.player.x, this.player.y - 20, `+${pickup.value} EN`, '#60a5fa', 1.1);
      audio.upgradeBuy();
      this.removePickup(pickup.id);
    } else if ((pickup.type === 'weapon' || pickup.type === 'shop_weapon') && pickup.weaponId) {
      const newWeapon = WEAPON_MAP[pickup.weaponId];
      if (!newWeapon) return;
      const oldWeapon = this.player.weapons[this.player.activeWeaponIdx];
      this.player.weapons[this.player.activeWeaponIdx] = newWeapon;
      this.runWeaponsUsed.add(newWeapon.name);
      audio.pickupWeapon();
      this.addFloatingText(this.player.x, this.player.y - 24, newWeapon.name, RARITY_COLORS[newWeapon.rarity], 1.1);
      this.emitLootUnread('weapon', pickup.weaponId);
      this.removePickup(pickup.id);

      if (oldWeapon) {
        // V1-Playtest-Fix: 主副手已满时，换下的武器自动收入背包武器仓
        // （上限 24；满仓才掉回地面），并给清晰拾取提示。
        const bag = this.inventoryState();
        const res = addBagWeapon(bag, oldWeapon.id, {
          affixes: this.weaponAffixes.get(oldWeapon.id) ?? [],
        });
        if (res.added) {
          this.commitInventory(res.state);
          const zh = getLanguage() === 'zh';
          this.addFloatingText(
            this.player.x,
            this.player.y - 44,
            zh ? `${oldWeapon.name} · 已入背包` : `${oldWeapon.name} → BAG`,
            '#7dd3fc',
            1.0,
          );
          this.showBanner(
            zh ? '获得武器 · 已入背包' : 'WEAPON STORED',
            oldWeapon.name,
            1.6,
          );
        } else {
          this.floor.pickups.push({
            id: this.nextPickupId++,
            type: 'weapon',
            x: pickup.x,
            y: pickup.y,
            vx: 0,
            vy: 0,
            value: 1,
            weaponId: oldWeapon.id,
            bobOffset: 0,
            life: 99999,
          });
        }
      }
    }
    this.emitHud();
  }

  private removePickup(id: number) {
    this.floor.pickups = this.floor.pickups.filter((p) => p.id !== id);
  }

  private findNearestInteractProp(): WorldProp | null {
    let best: WorldProp | null = null;
    let bestDist = 58;
    for (const p of this.floor.props) {
      if (!p.interactAction) continue;
      const d = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private findNearestInteractPickup(): PickupItem | null {
    let best: PickupItem | null = null;
    let bestDist = 42;
    for (const p of this.floor.pickups) {
      if (p.type !== 'weapon' && p.type !== 'shop_weapon' && p.type !== 'shop_heal' && p.type !== 'shop_energy') {
        continue;
      }
      const d = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private loop = (now: number) => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    // Shared FX decay runs even while paused so cutscene beats (which pause
    // the simulation) still see shake/screen-flash decay in real time.
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
    if (this.screenFlashTimer > 0) this.screenFlashTimer = Math.max(0, this.screenFlashTimer - dt);

    if (!this.isPaused) {
      this.pollGamepad();
      this.update(dt);
    }
    // V1-Live-Stage: 演剧舞台驱动（缩放回弹/实机演剧动画）——暂停期也运转，
    // 但只在「舞台激活 + 仅 cutscene 暂停」时真正演（见 stageTick）。
    this.stageTick(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  /**
   * V1-A E2-b: thin shared FX channel — cutscene presentation (line-beat
   * `shake` / `flash` effects) and combat reuse the SAME screen-shake /
   * white-flash / hitstop parameters. Pure presentation: no game state.
   */
  public cutsceneFx(fx: { shake?: number; flash?: boolean; hitstopMs?: number }): void {
    // M5-B accessibility: shake channel zeroes when settings.screenShake is off
    // (flash/hitstop stay — only camera shake is the motion trigger).
    if (fx.shake !== undefined && fx.shake > 0 && this.screenShakeEnabled())
      this.shakeMag = Math.max(this.shakeMag, fx.shake);
    if (fx.flash) this.screenFlashTimer = Math.max(this.screenFlashTimer, 0.26);
    if (fx.hitstopMs !== undefined && fx.hitstopMs > 0) {
      this.hitstopTimer = Math.max(this.hitstopTimer, fx.hitstopMs / 1000);
    }
  }

  private update(dt: number) {
    this.worldTime += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSubtext = null;
      }
    }

    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer -= dt;
      if (this.bossIntroTimer <= 0) {
        this.bossIntro = null;
      }
    }

    // M2: deferred build effects (echo_cast re-trigger)
    for (const tmr of [...this.buildTimers]) {
      tmr.t -= dt;
      if (tmr.t <= 0) {
        this.buildTimers = this.buildTimers.filter((other) => other !== tmr);
        tmr.fn();
      }
    }

    if (this.hubGateCooldown > 0) {
      this.hubGateCooldown -= dt;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt * 0.25);
      return;
    }

    // (screen flash / shake decay moved to the loop — shared with cutscenes)

    // Ambient forge embers + golden anvil sparks in Sanctuary + atmospheric dust/embers drifting in dungeon rooms
    if (this.floor.isHub && Math.random() < dt * 13) {
      const forge = this.floor.props.find((p) => p.type === 'forge');
      if (forge) {
        this.particles.push({
          x: forge.x + (Math.random() - 0.5) * 20,
          y: forge.y - 6,
          vx: (Math.random() - 0.5) * 16,
          vy: -24 - Math.random() * 20,
          size: 2.5,
          color: Math.random() < 0.5 ? '#fde047' : '#f97316',
          life: 0.95,
          maxLife: 0.95,
          fade: true,
        });
      }
      const anvil = this.floor.props.find((p) => p.type === 'anvil');
      if (anvil && Math.random() < 0.72) {
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.5;
        const spd = 22 + Math.random() * 34;
        this.particles.push({
          x: anvil.x + (Math.random() - 0.5) * 14,
          y: anvil.y - 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: Math.random() < 0.5 ? 2.2 : 1.5,
          color: Math.random() < 0.65 ? '#fef08a' : '#f59e0b',
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          fade: true,
        });
      }
    } else if (!this.floor.isHub && Math.random() < dt * 13) {
      const amb = this.floor.ambientParticle;
      const ambColor =
        amb === 'rain' ? '#93c5fd'
        : amb === 'spores' ? '#4ade80'
        : amb === 'embers' ? '#f97316'
        : amb === 'holy_motes' ? '#fef08a'
        : amb === 'ash' ? '#9ca3af'
        : amb === 'blood_sparks' ? '#f43f5e'
        : amb === 'steam_sparks' ? '#38bdf8'
        : amb === 'gold_leaf' ? '#facc15'
        : amb === 'frost_flakes' ? '#e0f2fe'
        : this.floor.biome.id === 'frost' ? '#bae6fd'
        : this.floor.biome.id === 'citadel' ? '#fb923c'
        : '#fde68a';
      const vx = amb === 'rain' ? -24 : (Math.random() - 0.5) * 14;
      const vy = amb === 'rain' ? 115 : amb === 'frost_flakes' ? 24 + Math.random() * 16 : -12 - Math.random() * 16;
      this.particles.push({
        x: this.camX + (Math.random() - 0.5) * 420,
        y: this.camY + (Math.random() - 0.5) * 260,
        vx,
        vy,
        size: amb === 'rain' ? 1.5 : Math.random() < 0.5 ? 2.2 : 1.5,
        color: ambColor,
        life: amb === 'rain' ? 0.65 : 1.35,
        maxLife: amb === 'rain' ? 0.65 : 1.35,
        fade: true,
      });
    }

    if (this.mode === 'TITLE_MENU') {
      this.player.animTime += dt * 2;
      this.pet.animTime += dt * 3;
      this.camX = this.floor.spawnX + Math.sin(this.worldTime * 0.35) * 44;
      this.camY = this.floor.spawnY - 42 + Math.cos(this.worldTime * 0.25) * 18;
      if (Math.random() < dt * 7) {
        this.particles.push({
          x: this.camX + (Math.random() - 0.5) * 420,
          y: this.camY + (Math.random() - 0.5) * 240,
          vx: (Math.random() - 0.5) * 12,
          vy: -14 - Math.random() * 14,
          size: 2,
          color: Math.random() < 0.6 ? '#fbbf24' : '#38bdf8',
          life: 1.8,
          maxLife: 1.8,
          fade: true,
        });
      }
      this.updateParticles(dt);
      return;
    }

    if (this.mode === 'PLAYING') {
      this.runTime += dt;
      // V1-B consumable enchant oils: real-time 30s windows (decay unpaused).
      if (this.frostOilTimer > 0) this.frostOilTimer = Math.max(0, this.frostOilTimer - dt);
      if (this.ashOilTimer > 0) this.ashOilTimer = Math.max(0, this.ashOilTimer - dt);
    }

    this.updateEnvModifier(dt);
    this.updatePlayer(dt);
    this.updatePet(dt);
    this.updateRoomTriggers();
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    // M3-A: gravity wells pull then explode; burn pools tick; orbit flames decay
    const explodedWells = weaponMechanics.updateWells(dt, (wx, wy, radius) => {
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - wx, e.y - wy);
        if (d < radius && d > 4) {
          const ang = Math.atan2(wy - e.y, wx - e.x);
          e.x += Math.cos(ang) * 90 * dt;
          e.y += Math.sin(ang) * 90 * dt;
          e.slowTimer = Math.max(e.slowTimer, 0.3);
        }
      }
    });
    for (const w of explodedWells) {
      this.triggerExplosion(w.x, w.y, w.explodeRadius, w.explodeDamage, true);
    }
    weaponMechanics.updateBurnPools(dt, (x, y, radius, dmg) => {
      for (const e of this.enemies) {
        if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
          this.damageEnemy(e, Math.max(1, Math.round(dmg * this.runStats().damageMult)), false, 0, 0, true);
        }
      }
    });
    weaponMechanics.updateOrbit(dt);
    this.updateHazards(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);

    // Camera follow (focus slightly on boss during boss intro!)
    const activeBoss = this.enemies.find((e) => e.isBoss);
    let targetCamX = this.player.x;
    let targetCamY = this.player.y;

    if (this.floor.isHub) {
      // Frame the entire Sanctuary Hub hall cleanly on screen with gentle player parallax
      const hubCenterX = 9.5 * TILE_SIZE;
      const hubCenterY = 7.25 * TILE_SIZE;
      targetCamX = hubCenterX + (this.player.x - hubCenterX) * 0.06;
      targetCamY = hubCenterY + (this.player.y - hubCenterY) * 0.06;
    } else if (this.bossIntroTimer > 0 && activeBoss) {
      targetCamX = this.player.x * 0.35 + activeBoss.x * 0.65;
      targetCamY = this.player.y * 0.35 + activeBoss.y * 0.65;
    } else {
      const activeZoom = this.getActiveZoom();
      const viewW = this.canvas.clientWidth / activeZoom;
      const viewH = this.canvas.clientHeight / activeZoom;
      const worldMouseX = this.camX - viewW / 2 + this.mouseScreenX / activeZoom;
      const worldMouseY = this.camY - viewH / 2 + this.mouseScreenY / activeZoom;
      const lookX = Math.max(-36, Math.min(36, (worldMouseX - this.player.x) * 0.14));
      const lookY = Math.max(-28, Math.min(28, (worldMouseY - this.player.y) * 0.14));
      targetCamX = this.player.x + lookX;
      targetCamY = this.player.y + lookY;
    }

    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 8);

    for (const p of this.floor.props) {
      if (p.hitFlash > 0) p.hitFlash -= dt;
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.065) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private findAutoAimTarget(): { x: number; y: number; radius: number } | null {
    if (!this.meta.autoAim) return null;

    let best: { x: number; y: number; radius: number } | null = null;
    let bestDist = 290;

    for (const e of this.enemies) {
      if (e.state === 'spawning' || e.entityClass === 'npc') continue;
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < bestDist && this.hasLineOfSight(this.player.x, this.player.y, e.x, e.y)) {
        bestDist = d;
        best = { x: e.x, y: e.y, radius: e.radius };
      }
    }

    // Also lock onto Training Dummy in the Sanctuary Hub!
    if (!best && this.mode === 'HUB') {
      const dummy = this.floor.props.find((p) => p.isDummy);
      if (dummy) {
        const d = Math.hypot(dummy.x - this.player.x, dummy.y - this.player.y);
        if (d < 220) {
          best = { x: dummy.x, y: dummy.y, radius: 14 };
        }
      }
    }

    return best;
  }

  private hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.floor(dist / 16));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (this.isSolidTileAt(px, py)) return false;
    }
    return true;
  }

  private getPlayerPose(): KnightPoseInput {
    const p = this.player;
    const activeW = p.weapons[p.activeWeaponIdx];
    const moveAngle = Math.hypot(p.vx, p.vy) > 4 ? Math.atan2(p.vy, p.vx) : p.aimAngle;
    return {
      heroId: this.meta.selectedHero,
      x: p.x,
      y: p.y,
      facing: p.facing,
      aimAngle: p.aimAngle,
      walkPhase: p.walkPhase,
      moveBlend: p.moveBlend,
      moveAngle,
      recoil: p.recoil,
      meleeSwing: p.meleeSwingTimer * 0.22,
      meleeDir: p.meleeSwingDir,
      dashTimer: p.dashTimer,
      skillAnim: p.skillAnimTimer / 0.42,
      hasteActive: p.hasteTimer > 0,
      worldTime: this.worldTime,
      weaponId: activeW ? activeW.id : 'rusty_revolver',
      weaponKind: activeW ? activeW.kind : 'bullet',
      weaponColor: activeW ? activeW.color : '#ffd670',
    };
  }

  private updatePlayer(dt: number) {
    const stats = this.runStats();

    if (this.player.fireCooldown > 0) this.player.fireCooldown -= dt;
    if (this.player.dashCooldown > 0) this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    if (this.player.hasteTimer > 0) this.player.hasteTimer = Math.max(0, this.player.hasteTimer - dt);
    if (this.player.skillAnimTimer > 0) this.player.skillAnimTimer = Math.max(0, this.player.skillAnimTimer - dt);
    if (this.player.iFrames > 0) this.player.iFrames -= dt;
    if (this.player.hitFlash > 0) this.player.hitFlash -= dt;
    if (this.player.recoil > 0) this.player.recoil = Math.max(0, this.player.recoil - dt * 7.2);
    if (this.player.pumpTimer > 0) this.player.pumpTimer = Math.max(0, this.player.pumpTimer - dt * 3.4);
    if (this.player.meleeSwingTimer > 0) {
      this.player.meleeSwingTimer = Math.max(0, this.player.meleeSwingTimer - dt * 4.2);
    }
    if (this.player.critFrenzyTimer > 0) this.player.critFrenzyTimer = Math.max(0, this.player.critFrenzyTimer - dt);
    if (this.player.phantomTimer > 0) {
      this.player.phantomTimer = Math.max(0, this.player.phantomTimer - dt);
      if (this.player.phantomTimer <= 0) this.build.setPhantomCount(0);
    }

    if (this.player.shield < this.player.maxShield) {
      this.player.shieldRegenTimer += dt;
      if (this.player.shieldRegenTimer >= stats.shieldRegenDelay) {
        this.player.shieldRegenAcc += dt * stats.shieldRegenRate;
        if (this.player.shieldRegenAcc >= 1) {
          this.player.shieldRegenAcc -= 1;
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + 1);
          this.spawnBurst(this.player.x, this.player.y, '#94a3b8', 5, 45);
        }
      }
    }
    // M2: aegis_gate re-arms each time the shield refills to max
    if (this.player.shield >= this.player.maxShield) {
      this.build.armGate();
      // 铁壁猫 shield_bubble re-arms on refill (10s cooldown between bubbles);
      // shield_overflow_guard re-arms once per shield cycle.
      const bubble = this.catEffects().find((fx): fx is Extract<CatFormEffect, { kind: 'shield_bubble' }> => fx.kind === 'shield_bubble');
      if (bubble && !this.catBubbleArmed && this.catBubbleCd <= 0) this.catBubbleArmed = true;
      const guard = this.catEffects().find((fx): fx is Extract<CatFormEffect, { kind: 'shield_overflow_guard' }> => fx.kind === 'shield_overflow_guard');
      if (guard) this.catOverflowGuardArmed = true;
    }

    // Aiming: Auto-Aim lock-on if enabled and target visible, otherwise manual mouse aim
    this.lockedTarget = this.findAutoAimTarget();
    if (this.lockedTarget) {
      this.player.aimAngle = Math.atan2(this.lockedTarget.y - this.player.y, this.lockedTarget.x - this.player.x);
    } else {
      const activeZoom = this.getActiveZoom();
      const viewW = this.canvas.clientWidth / activeZoom;
      const viewH = this.canvas.clientHeight / activeZoom;
      const worldMouseX = this.camX - viewW / 2 + this.mouseScreenX / activeZoom;
      const worldMouseY = this.camY - viewH / 2 + this.mouseScreenY / activeZoom;
      this.player.aimAngle = Math.atan2(worldMouseY - this.player.y, worldMouseX - this.player.x);
    }
    // V1-E: right-stick aim wins over auto-aim/mouse while deflected (twin-stick).
    if (this.padAimAngle !== null) {
      this.player.aimAngle = this.padAimAngle;
      this.lockedTarget = null;
    }
    this.player.facing = Math.cos(this.player.aimAngle) >= 0 ? 1 : -1;

    const hasteMoveMult = this.player.hasteTimer > 0 ? 1.38 : 1.0;
    // M5-B: frost chill surge rides the same channel (envSurgeMult = 1 when off).
    const effectiveMoveSpeed = stats.moveSpeed * hasteMoveMult * this.envSurgeMult;

    let reqVx = 0;
    let reqVy = 0;
    const wasDashing = this.player.dashTimer > 0;
    if (wasDashing) {
      this.player.dashTimer -= dt;
      const dashSpeed = effectiveMoveSpeed * 2.65;
      reqVx = this.player.dashDx * dashSpeed;
      reqVy = this.player.dashDy * dashSpeed;
      this.dashGhostTimer -= dt;
      if (this.dashGhostTimer <= 0) {
        this.dashGhostTimer = 0.036;
        this.afterImages.push({
          pose: this.getPlayerPose(),
          life: 0.28,
          maxLife: 0.28,
        });
      }
    } else {
      let ix = 0;
      let iy = 0;
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iy -= 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iy += 1;
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;
      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        reqVx = (ix / len) * effectiveMoveSpeed;
        reqVy = (iy / len) * effectiveMoveSpeed;
        if (this.player.hasteTimer > 0 && Math.random() < 0.35) {
          this.afterImages.push({
            pose: this.getPlayerPose(),
            life: 0.16,
            maxLife: 0.16,
          });
        }
      }
    }

    const oldX = this.player.x;
    const oldY = this.player.y;
    this.moveWithCollision(this.player, reqVx * dt, reqVy * dt);

    // Emit crisp glowing cyan ground wake slash streak behind dashing hero boots (Screenshot 2!)
    if (wasDashing && Math.hypot(this.player.x - oldX, this.player.y - oldY) > 0.5) {
      const heroId = this.meta.selectedHero;
      const wakeCol =
        heroId === 'al_bhed_tinker'
          ? '#4ade80'
          : heroId === 'blitz_striker'
            ? '#38bdf8'
            : '#22d3ee';
      this.dashWakes.push({
        x1: oldX,
        y1: oldY + 12,
        x2: this.player.x,
        y2: this.player.y + 12,
        color: wakeCol,
        life: 0.34,
        maxLife: 0.34,
      });
    }

    // Compute true realized velocity (prevents legs sprinting in place against walls!)
    const realVx = (this.player.x - oldX) / Math.max(0.0001, dt);
    const realVy = (this.player.y - oldY) / Math.max(0.0001, dt);
    this.player.vx = realVx;
    this.player.vy = realVy;

    const realSpeed = Math.hypot(realVx, realVy);
    const targetBlend = wasDashing ? 1 : Math.min(1, realSpeed / Math.max(1, stats.moveSpeed * 0.45));
    this.player.moveBlend += (targetBlend - this.player.moveBlend) * Math.min(1, dt * 13);

    if (realSpeed > 6 && !wasDashing) {
      // Advance gait forward when walking forward, reverse smoothly when backpedaling!
      const forwardRatio = (realVx * this.player.facing) / Math.max(1, realSpeed);
      const strideDir = forwardRatio < -0.25 ? -1 : 1;
      this.player.walkPhase += strideDir * (realSpeed / 12.2) * dt;
      this.player.animTime += dt * 9;

      // Spawn subtle dust puff at exact foot-plant moment!
      const stepSign = Math.cos(this.player.walkPhase) >= 0 ? 1 : -1;
      if (stepSign !== this.player.prevStepSign && this.player.moveBlend > 0.35) {
        this.player.prevStepSign = stepSign;
        const dustCol = this.floor.isHub
          ? '#a68b6b'
          : this.floor.biome.id === 'frost'
            ? '#bae6fd'
            : this.floor.biome.id === 'citadel'
              ? '#78716c'
              : '#94a3b8';
        for (let i = 0; i < 2; i++) {
          this.particles.push({
            x: this.player.x + (Math.random() - 0.5) * 6,
            y: this.player.y + 14,
            vx: -realVx * 0.14 + (Math.random() - 0.5) * 16,
            vy: -8 - Math.random() * 10,
            size: 2,
            color: dustCol,
            life: 0.24,
            maxLife: 0.24,
            fade: true,
          });
        }
      }
    } else {
      this.player.animTime += dt * 2.5;
    }

    // Hub northern portal walk-in trigger
    if (this.mode === 'HUB' && this.hubGateCooldown <= 0) {
      const gate = this.floor.props.find((p) => p.type === 'portal_hub');
      if (gate && Math.hypot(this.player.x - gate.x, this.player.y - (gate.y + 12)) < 24) {
        if (this.meta.unlockedBiomes.length > 1) {
          this.hubGateCooldown = 1.2;
          this.player.y += 22;
          audio.uiClick();
          this.callbacks.onOpenModal('crypt_gate');
        } else {
          audio.roomClear();
          this.startNewRun(0, 0);
        }
        return;
      }
    }

    if ((this.mouseDown || this.padFire) && this.player.fireCooldown <= 0) {
      this.fireActiveWeapon();
    }
    const activeWeapon = this.player.weapons[this.player.activeWeaponIdx];
    if (activeWeapon) {
      const fireNow = weaponMechanics.chargeUpdate(
        activeWeapon.id,
        (this.mouseDown || this.padFire) && this.player.fireCooldown <= 0,
        dt,
      );
      if (fireNow) this.fireActiveWeapon();
    }
  }

  private fireActiveWeapon() {
    const weapon = this.player.weapons[this.player.activeWeaponIdx];
    if (!weapon) return;
    // echo_longbow charge_pierce: holding charges the shot; fires on release
    if (weapon.mechanic === 'charge_pierce' && (this.mouseDown || this.padFire)) return;
    const stats = this.runStats();

    if (weapon.energyCost > 0 && this.player.energy < weapon.energyCost) {
      this.player.fireCooldown = 0.28;
      this.addFloatingText(this.player.x, this.player.y - 22, 'LOW ENERGY', '#60a5fa', 0.9);
      return;
    }

    // Don't drain energy when practicing inside the Sanctuary Hub!
    if (this.mode === 'PLAYING') {
      // affix_arcane energy_cost_pct: negative pct = cheaper casts.
      const energyPct = this.activeAffixEffects().reduce((a, fx) => (fx.kind === 'energy_cost_pct' ? a + fx.pct : a), 0);
      const cost = Math.max(0, Math.round(weapon.energyCost * (1 + energyPct)));
      this.player.energy = Math.max(0, this.player.energy - cost);
    }
    const hasteFireMult = (this.player.hasteTimer > 0 ? 1.45 : 1.0) * stats.fireRateMult * (this.player.critFrenzyTimer > 0 ? 1.15 : 1.0);
    this.player.fireCooldown = 1 / (weapon.fireRate * hasteFireMult);

    // Query exact barrel tip BEFORE applying kickback so projectile & flash originate right at the muzzle!
    const muzzle = getKnightWeaponMuzzleWorldPos(this.getPlayerPose());
    const muzzleX = muzzle.x;
    const muzzleY = muzzle.y;

    this.player.recoil = 1.0;
    const rigSpec = getWeaponRigSpec(weapon.id);
    if (rigSpec.pumpAction) {
      this.player.pumpTimer = 1.0;
    }

    const critRoll = Math.random() * 100 < weapon.critChance + stats.critBonus;
    // critDamage: engine baseline 1.85 + build increments incl. overflow (M2 docs v1.2)
    const critMult = this.build.stats.critDamage;
    // affix_focus charge_damage_pct: laser/charge weapons hit harder.
    const chargePct = this.activeAffixEffects().reduce((a, fx) => (fx.kind === 'charge_damage_pct' ? a + fx.pct : a), 0);
    const dmg = Math.max(
      1,
      Math.round(
        weapon.damage *
          stats.damageMult *
          this.runDamageBuffMult *
          weaponMechanics.activeDamageMult() *
          (weapon.kind === 'laser' ? 1 + chargePct : 1) *
          (critRoll ? critMult : 1),
      ),
    );

    audio.shoot(weapon.kind);

    if (weapon.kind === 'melee') {
      this.player.meleeSwingTimer = 1.0;
      this.player.meleeSwingDir = this.player.meleeSwingDir >= 0 ? -1 : 1;

      const range = weapon.meleeRange || 56;
      this.slashArcs.push({
        x: this.player.x,
        y: this.player.y,
        angle: this.player.aimAngle,
        radius: range,
        life: 0.14,
        maxLife: 0.14,
        color: weapon.color,
      });

      let deflected = false;
      this.projectiles = this.projectiles.filter((p) => {
        if (p.fromPlayer) return true;
        const dx = p.x - this.player.x;
        const dy = p.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= range + 10) {
          const angDiff = Math.abs(this.angleDiff(Math.atan2(dy, dx), this.player.aimAngle));
          if (angDiff <= 1.25) {
            this.spawnBurst(p.x, p.y, '#e2e8f0', 5, 85);
            deflected = true;
            return false;
          }
        }
        return true;
      });
      if (deflected) audio.deflect();

      for (const e of this.enemies) {
        if (e.state === 'spawning') continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= range + e.radius) {
          const angDiff = Math.abs(this.angleDiff(Math.atan2(dy, dx), this.player.aimAngle));
          if (angDiff <= 1.2) {
            this.damageEnemy(e, dmg, critRoll, Math.cos(this.player.aimAngle) * 160, Math.sin(this.player.aimAngle) * 160);
            const ch = weaponMechanics.meleeHitForChain(weapon.id);
            if (ch.chain) {
              const others = this.enemies
                .filter((o) => o !== e && o.state !== 'spawning')
                .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
                .slice(0, ch.targets);
              for (const o of others) {
                this.damageEnemy(o, Math.max(1, Math.round(dmg * ch.dmgPct)), false, 0, 0, true);
                this.spawnBurst(o.x, o.y, '#facc15', 8, 100);
              }
            }
          }
        }
      }
      for (const prop of [...this.floor.props]) {
        if (!prop.destructible) continue;
        const dist = Math.hypot(prop.x - this.player.x, prop.y - this.player.y);
        if (dist <= range + 14) {
          this.damageProp(prop, dmg, critRoll);
        }
      }
      return;
    }

    // Muzzle flash & brass casings for ranged weapons
    this.muzzleFlashes.push({
      x: muzzleX,
      y: muzzleY,
      angle: this.player.aimAngle,
      color: weapon.accentColor,
      life: 0.065,
      maxLife: 0.065,
      size: weapon.kind === 'spread' || weapon.kind === 'rocket' ? 11 : 7,
    });
    if (weapon.kind === 'bullet' || weapon.kind === 'spread') {
      const ejectAng = this.player.aimAngle + (this.player.facing > 0 ? -Math.PI * 0.65 : Math.PI * 0.65);
      this.casings.push({
        x: this.player.x + Math.cos(this.player.aimAngle) * 6,
        y: this.player.y + 2,
        vx: Math.cos(ejectAng) * (35 + Math.random() * 25),
        vy: Math.sin(ejectAng) * (35 + Math.random() * 25) - 18,
        life: 0.45,
        maxLife: 0.45,
      });
    }

    if (weapon.kind === 'laser') {
      const maxLen = 460;
      const step = 6;
      const cos = Math.cos(this.player.aimAngle);
      const sin = Math.sin(this.player.aimAngle);
      let endX = muzzleX;
      let endY = muzzleY;
      const hitEnemyIds = new Set<number>();
      const hitPropIds = new Set<number>();

      for (let d = 0; d < maxLen; d += step) {
        const px = muzzleX + cos * d;
        const py = muzzleY + sin * d;
        if (this.isSolidTileAt(px, py)) {
          endX = px;
          endY = py;
          break;
        }
        endX = px;
        endY = py;

        for (const e of this.enemies) {
          if (e.state === 'spawning' || hitEnemyIds.has(e.id)) continue;
          if (Math.hypot(e.x - px, e.y - py) <= e.radius + 7) {
            hitEnemyIds.add(e.id);
            this.damageEnemy(e, dmg, critRoll, cos * 80, sin * 80);
          }
        }
        for (const prop of [...this.floor.props]) {
          if (
            prop.destructible &&
            !hitPropIds.has(prop.id) &&
            Math.abs(prop.x - px) < prop.w / 2 + 4 &&
            Math.abs(prop.y - py) < prop.h / 2 + 4
          ) {
            hitPropIds.add(prop.id);
            this.damageProp(prop, dmg, critRoll);
          }
        }
      }

      this.lasers.push({
        x1: muzzleX,
        y1: muzzleY,
        x2: endX,
        y2: endY,
        color: weapon.color,
        life: 0.16,
        maxLife: 0.16,
        width: 7,
      });
      this.spawnBurst(endX, endY, weapon.color, 10, 120);
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      return;
    }

    let count = weapon.projectiles;
    if (weapon.kind === 'bullet' || weapon.kind === 'spread') {
      count += this.build.stats.extraProjectiles; // M2: barrage relics/perks
    }
    const spreadRad = (weapon.spread * Math.PI) / 180;
    for (let i = 0; i < count; i++) {
      let angleOffset = 0;
      if (count > 1 && weapon.kind === 'spread') {
        angleOffset = -spreadRad / 2 + (spreadRad / (count - 1)) * i + (Math.random() - 0.5) * 0.05;
      } else if (count === 2) {
        angleOffset = (i === 0 ? -0.06 : 0.06) + (Math.random() - 0.5) * 0.04;
      } else if (count > 1) {
        angleOffset = -spreadRad / 2 + (spreadRad / (count - 1)) * i;
      } else {
        angleOffset = (Math.random() - 0.5) * spreadRad;
      }

      const ang = this.player.aimAngle + angleOffset;
      this.projectiles.push({
        id: this.nextProjId++,
        fromPlayer: true,
        kind: weapon.kind,
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * weapon.projectileSpeed,
        vy: Math.sin(ang) * weapon.projectileSpeed,
        radius: weapon.kind === 'rocket' ? 6 : weapon.kind === 'homing' ? 5 : 4,
        damage: dmg,
        crit: critRoll,
        color: weapon.color,
        coreColor: weapon.accentColor,
        weaponId: weapon.id,
        life: weapon.kind === 'spread' ? 0.55 : 1.35,
        maxLife: 1.35,
        pierceLeft: (weapon.pierce || 0) + this.build.stats.extraPierce,
        // affix_blast blast_radius_pct widens the player's explosions.
        blastRadius: Math.round((weapon.blastRadius || 0) * (1 + this.activeAffixEffects().reduce((a, fx) => (fx.kind === 'blast_radius_pct' ? a + fx.pct : a), 0))),
        homing: weapon.kind === 'homing',
        hitIds: new Set<number>(),
      });

      // M3-A obsidian_fan: crit fires one extra projectile free of charge
      if (weaponMechanics.critExtraProjectile(weapon.id, critRoll)) {
        const spread = weapon.spread * (Math.PI / 180);
        const extraAng = this.player.aimAngle + (Math.random() - 0.5) * spread;
        this.projectiles.push({
          id: this.nextProjId++,
          fromPlayer: true,
          kind: 'bullet',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(extraAng) * weapon.projectileSpeed,
          vy: Math.sin(extraAng) * weapon.projectileSpeed,
          radius: 6,
          damage: dmg,
          crit: critRoll,
          color: weapon.color,
          coreColor: weapon.accentColor,
          weaponId: weapon.id,
          life: 0.55,
          maxLife: 0.55,
          pierceLeft: (weapon.pierce || 0) + this.build.stats.extraPierce,
          blastRadius: 0,
          homing: false,
          hitIds: new Set<number>(),
        });
      }
    }

    this.spawnBurst(muzzleX, muzzleY, weapon.accentColor, 3, 75);
    if (weapon.kind === 'spread' || weapon.kind === 'rocket') {
      this.shakeMag = Math.max(this.shakeMag, 3.8);
    } else {
      this.shakeMag = Math.max(this.shakeMag, 1.2);
    }
  }

  private updatePet(dt: number) {
    const stats = this.runStats(); // M2: pet damage/cadence bonuses
    // V1-A cat form cooldowns + affix energy_on_crit per-target cooldowns.
    if (this.catCritEnergyCd > 0) this.catCritEnergyCd -= dt;
    if (this.catBubbleCd > 0) this.catBubbleCd -= dt;
    for (const [id, cd] of this.affixCritEnergyCd) {
      if (cd - dt <= 0) this.affixCritEnergyCd.delete(id);
      else this.affixCritEnergyCd.set(id, cd - dt);
    }
    this.pet.animTime += dt * 6;
    if (this.pet.attackCd > 0) this.pet.attackCd -= dt;
    if (this.pet.pounceTimer > 0) this.pet.pounceTimer = Math.max(0, this.pet.pounceTimer - dt * 4.5);

    let targetX = this.player.x - this.player.facing * 24;
    let targetY = this.player.y + 10;
    let targetEnemy: EnemyEntity | null = null;

    if (this.mode === 'PLAYING' && this.enemies.length > 0) {
      let minDist = 115;
      for (const e of this.enemies) {
        if (e.state === 'spawning' || e.entityClass === 'npc') continue;
        const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
        if (d < minDist) {
          minDist = d;
          targetEnemy = e;
        }
      }
      if (targetEnemy) {
        targetX = targetEnemy.x;
        targetY = targetEnemy.y;
      }
    }

    const dx = targetX - this.pet.x;
    const dy = targetY - this.pet.y;
    const dist = Math.hypot(dx, dy);
    let movedSpeed = 0;
    if (dist > 14) {
      const spd = targetEnemy ? 156 : 138;
      this.pet.x += (dx / dist) * spd * dt;
      this.pet.y += (dy / dist) * spd * dt;
      this.pet.facing = dx >= 0 ? 1 : -1;
      movedSpeed = spd;
    }

    const targetBlend = Math.min(1, movedSpeed / 60);
    this.pet.moveBlend += (targetBlend - this.pet.moveBlend) * Math.min(1, dt * 12);
    if (movedSpeed > 5) {
      this.pet.walkPhase += (movedSpeed / 10.5) * dt;
    }

    if (targetEnemy && dist < targetEnemy.radius + 16 && this.pet.attackCd <= 0) {
      // V1-A catProfile (docs §6): pounce cadence + damage come from the
      // evolution profile; form effects dispatch by `kind` below.
      const cp = this.catRun.profile;
      this.pet.attackCd = cp.pounceInterval / this.build.stats.petAttackCdMult; // cat_bell rides cadence
      this.pet.pounceTimer = 1.0;
      const slashAng = Math.atan2(targetEnemy.y - this.pet.y, targetEnemy.x - this.pet.x);
      this.slashArcs.push({
        x: this.pet.x,
        y: this.pet.y,
        angle: slashAng,
        radius: 20,
        life: 0.13,
        maxLife: 0.13,
        color: cp.accent,
      });
      this.spawnImpactFlash(targetEnemy.x, targetEnemy.y, '#7dd3fc', 12);

      const weapon = this.player.weapons[this.player.activeWeaponIdx];
      const base = Math.max(1, weapon ? weapon.damage : 4);
      const spiritflame = this.catEffects().find((fx): fx is Extract<CatFormEffect, { kind: 'spiritflame_pounce' }> => fx.kind === 'spiritflame_pounce');
      if (spiritflame && weapon) {
        // 灵火猫: the pounce splits into N seeking spirit flames.
        for (let i = 0; i < spiritflame.count; i++) {
          const ang = slashAng + (i - (spiritflame.count - 1) / 2) * 0.34;
          const dmg = Math.max(1, Math.round(base * spiritflame.damagePct * stats.damageMult * stats.petDamageMult * cp.damageMult));
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: true,
            kind: 'homing',
            x: this.pet.x,
            y: this.pet.y,
            vx: Math.cos(ang) * 240,
            vy: Math.sin(ang) * 240,
            radius: 4,
            damage: dmg,
            crit: false,
            color: cp.accent,
            coreColor: '#fde68a',
            life: 1.2,
            maxLife: 1.2,
            pierceLeft: 0,
            blastRadius: 0,
            homing: true,
            hitIds: new Set<number>(),
          });
        }
      } else {
        // Cat crit: crit_inherit (% of the player's crit) + crit_bonus points.
        let critChance = weapon ? weapon.critChance + stats.critBonus : 5;
        for (const fx of this.catEffects()) {
          if (fx.kind === 'crit_inherit') critChance *= fx.pct;
          if (fx.kind === 'crit_bonus') critChance += fx.pct;
        }
        const crit = Math.random() * 100 < critChance;
        let dmg = Math.max(1, Math.round(base * cp.pounceDamagePct * stats.damageMult * stats.petDamageMult * cp.damageMult));
        if (crit) dmg = Math.max(2, Math.round(dmg * this.build.stats.critDamage));
        this.damageEnemy(targetEnemy, dmg, crit, Math.cos(slashAng) * 50, Math.sin(slashAng) * 50, false, 'pet');

        if (crit) {
          // crit_energy (cooldown) + shadow_burst (AoE on pounce crit).
          for (const fx of this.catEffects()) {
            if (fx.kind === 'crit_energy' && this.catCritEnergyCd <= 0) {
              this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + fx.amount);
              this.catCritEnergyCd = fx.cooldown;
            }
            if (fx.kind === 'shadow_burst') {
              const blast = Math.max(1, Math.round(base * fx.damagePct * stats.damageMult * stats.petDamageMult * cp.damageMult));
              this.spawnShockwave(targetEnemy.x, targetEnemy.y, fx.radius, '#6d5a8d', 0.3, 3);
              for (const other of this.enemies) {
                if (other === targetEnemy || other.state === 'spawning' || other.entityClass === 'npc') continue;
                if (Math.hypot(other.x - targetEnemy.x, other.y - targetEnemy.y) <= fx.radius + other.radius) {
                  this.damageEnemy(other, blast, false, 0, 0, true, 'aoe');
                }
              }
            }
          }
        }

        // status_on_pounce: chill/poison ride the pounce (status_duration scales).
        const statusDur = this.build.stats.statusDurationMult;
        for (const fx of this.catEffects()) {
          if (fx.kind === 'status_on_pounce') {
            const mult = 1 + this.catEffects().reduce((a, f) => (f.kind === 'status_duration' ? a + f.pct : a), 0);
            if (fx.chill > 0) {
              targetEnemy.slowTimer = Math.max(targetEnemy.slowTimer, fx.chill * mult * statusDur);
            }
            if (fx.poison > 0) {
              targetEnemy.poisonTimer = Math.max(targetEnemy.poisonTimer, fx.poison * mult * statusDur);
              targetEnemy.poisonTick = this.build.poisonTickInterval();
            }
          }
        }
      }
      this.spawnBurst(targetEnemy.x, targetEnemy.y, cp.accent, 7, 80);
    }

    // relic_clockwork_cat: homing shot every 3s (70% weapon damage × pet mult)
    if (this.mode === 'PLAYING' && this.build.hasTriggerEffect('pet_attack', 'cat_shot')) {
      this.pet.shotTimer -= dt;
      if (this.pet.shotTimer <= 0) {
        this.pet.shotTimer = 3;
        const target = this.enemies
          .filter((en) => en.state !== 'spawning' && en.entityClass !== 'npc')
          .sort((a, b) => Math.hypot(a.x - this.pet.x, a.y - this.pet.y) - Math.hypot(b.x - this.pet.x, b.y - this.pet.y))[0];
        const weapon = this.player.weapons[this.player.activeWeaponIdx];
        if (target && weapon) {
          const ang = Math.atan2(target.y - this.pet.y, target.x - this.pet.x);
          const dmg = Math.max(1, Math.round(weapon.damage * stats.damageMult * 0.7 * stats.petDamageMult));
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: true,
            kind: 'homing',
            x: this.pet.x,
            y: this.pet.y,
            vx: Math.cos(ang) * 260,
            vy: Math.sin(ang) * 260,
            radius: 4,
            damage: dmg,
            crit: false,
            color: '#38bdf8',
            coreColor: '#e0f2fe',
            life: 1.4,
            maxLife: 1.4,
            pierceLeft: 0,
            blastRadius: 0,
            homing: true,
            hitIds: new Set<number>(),
          });
        }
      }
    }
  }

  private updateRoomTriggers() {
    if (this.mode !== 'PLAYING') return;
    this.checkSecretWalls();

    const currentRoom = this.getRoomContaining(this.player.x, this.player.y);
    if (!currentRoom) return;

    if (!currentRoom.visited) {
      currentRoom.visited = true;
      currentRoom.discovered = true;
      gameBus.emit('room:entered', {
        roomId: currentRoom.id,
        type: currentRoom.type,
        floorId: this.floorIdOf(this.floorIndex),
      });
      for (const cid of currentRoom.connections) {
        const adj = this.floor.rooms.find((r) => r.id === cid);
        if (adj) adj.discovered = true;
      }
    }

    if (!currentRoom.cleared && !currentRoom.active) {
      const margin = TILE_SIZE * 0.9;
      const minX = currentRoom.tx * TILE_SIZE + margin;
      const maxX = (currentRoom.tx + currentRoom.tw) * TILE_SIZE - margin;
      const minY = currentRoom.ty * TILE_SIZE + margin;
      const maxY = (currentRoom.ty + currentRoom.th) * TILE_SIZE - margin;

      if (this.player.x > minX && this.player.x < maxX && this.player.y > minY && this.player.y < maxY) {
        currentRoom.active = true;
        currentRoom.wave = 1;
        audio.doorLock();
        if (currentRoom.type === 'boss') {
          audio.bossIntro();
          audio.setMusicTrack('boss');
          const bType = this.floor.bossType || 'boss_warden';
          gameBus.emit('boss:intro', { bossKey: bType, floorId: this.floorIdOf(this.floorIndex) });
          // V1-D: catalog boss (campaign act boss / rush sequence) shows its real
          // name; legacy arena path keeps the tBoss table.
          const catEntry = bossEntry(this.campaignBossKey);
          const bLoc = tBoss(bType);
          this.bossIntro = catEntry
            ? {
                bossType: bType,
                // V3-A: intro 卡片名本地化（zh 模式不再恒显英文）。
                name: bossDisplayText(
                  this.campaignBossKey,
                  getLanguage() === 'zh' ? 'zh' : 'en',
                  catEntry.name,
                ),
                subtitle: catEntry.subtitle,
                accentColor: catEntry.accentColor,
              }
            : {
                bossType: bType,
                name: bLoc.name,
                subtitle: bLoc.subtitle,
                accentColor: this.floor.biome.accent,
              };
          this.bossIntroTimer = 2.1;
          this.spawnBoss(currentRoom);
        } else {
          this.spawnRoomWave(currentRoom);
        }
        this.emitHud();
      }
    }

    for (const room of this.floor.rooms) {
      if (!room.active) continue;
      const aliveInRoom = this.enemies.some((e) => e.roomId === room.id);
      if (!aliveInRoom) {
        if (room.wave < room.maxWaves) {
          room.wave++;
          this.spawnRoomWave(room);
        } else {
          room.active = false;
          room.cleared = true;
          audio.roomClear();
          if (room.type === 'boss') {
            audio.setMusicTrack('dungeon');
          }
          this.onRoomCleared(room);
          gameBus.emit('room:cleared', { roomId: room.id, type: room.type });
          // V1-A shrine_echo shield_per_rooms: every N combat rooms → +1 shield.
          if (this.shrineEchoCfg && room.type === 'combat') {
            this.shrineEchoRooms++;
            if (this.shrineEchoRooms >= this.shrineEchoCfg.rooms) {
              this.shrineEchoRooms = 0;
              this.player.shield = Math.min(this.player.maxShield, this.player.shield + this.shrineEchoCfg.amount);
              this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 6, 60);
            }
          }
          // M2 field_repair: every 2 combat rooms → 1 HP
          const heal = this.build.onRoomCleared(room.type);
          if (heal > 0 && this.player.hp < this.player.maxHp) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
            this.addFloatingText(this.player.x, this.player.y - 24, `+${heal} HP`, '#4ade80', 1);
          }
          this.emitHud();
        }
      }
    }
  }

  private spawnRoomWave(room: RoomDef) {
    // E2 campaign: ActFloorConfig wave sizes (enemiesPerWave 5–10)
    const campaign = this.campaignAct !== null;
    const baseCount = campaign
      ? this.campaignWaveRange[0] + Math.floor(Math.random() * (this.campaignWaveRange[1] - this.campaignWaveRange[0] + 1))
      : 3 + Math.floor(this.floorIndex * 0.65) + (room.wave - 1);
    // V1-B daily 'mod:enemyCount': wave size multiplier (rounded, hard-capped).
    const dailyCountMult = this.dailyFactors ? this.dailyParams.enemyCountMult : 1;
    const count = Math.min(11, Math.round((campaign ? baseCount : Math.min(7, baseCount)) * dailyCountMult));
    // Elite rooms roll their elite in the final wave (eliteCount per segment)
    const eliteWave =
      campaign && room.maxWaves > 0 && room.wave === room.maxWaves && this.campaignEliteRooms.has(room.id);
    // V1-B daily 'mod:extraElites': extra elites join the elite wave.
    const extraElites = this.dailyFactors ? this.dailyParams.extraElites : 0;
    // V1-D 誓约精英率：非精英房的每波末位按阶梯概率追加 1 只精英。
    const oathEliteRoll =
      !eliteWave && this.runOathLevel > 0 && Math.random() < oathLevelDef(this.runOathLevel).eliteChanceAdd;

    const biomePools: Record<string, EnemyType[]> = {
      catacombs: ['goblin_grunt', 'goblin_sniper', 'bone_knight', 'slime_bomber'],
      frost: ['frost_mage', 'goblin_sniper', 'bone_knight', 'cursed_turret'],
      citadel: ['flame_imp', 'citadel_heavy', 'cursed_turret', 'slime_bomber', 'bone_knight'],
    };
    const pool = biomePools[this.floor.biome.id] || biomePools.catacombs;

    for (let i = 0; i < count; i++) {
      const pos = this.findSafeSpawnInRoom(room);
      const makeElite =
        (eliteWave && i >= count - 1 - extraElites) ||
        (oathEliteRoll && i === count - 1);

      if (campaign && this.campaignAct !== null && this.campaignAct >= 1 && this.campaignAct <= 10) {
        const mobDef = pickVol1MobForAct(this.campaignAct);
        this.spawnVol1Mob(mobDef, pos.x, pos.y, room.id, makeElite);
      } else {
        const type = pool[Math.floor(Math.random() * pool.length)];
        if (makeElite) this.spawnElite(type, pos.x, pos.y, room.id);
        else this.createEnemy(type, pos.x, pos.y, room.id);
      }
    }

    // V1-B daily 'mod:poisonPools' (瘴气): toxic pools seep in at wave start.
    if (this.dailyFactors && this.dailyParams.poisonPools > 0) {
      for (let i = 0; i < this.dailyParams.poisonPools; i++) {
        const pos = this.findSafeSpawnInRoom(room);
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'poison',
          x: pos.x,
          y: pos.y,
          radius: 40,
          timer: 7 + Math.random() * 4,
          maxTimer: 11,
          damage: 1,
          tickTimer: 0.45,
          fromPlayer: false,
        });
      }
    }
  }

  private spawnBoss(room: RoomDef) {
    const cx = (room.tx + room.tw / 2) * TILE_SIZE;
    const cy = (room.ty + room.th / 2) * TILE_SIZE;
    const bossType = this.floor.bossType || 'boss_warden';
    const catalog = bossEntry(this.campaignBossKey);
    // V1-Playtest-Fix: Boss 压迫感重塑 — 所有战役目录 Boss 走专属放大
    // （中 Boss 1.85×，大型 Boss（守墓人/执灯人）1.25×），碰撞半径只按
    // 放大幅度的 22% 安全膨胀（防卡墙），渲染层强制走 Boss 专属分支。
    const visualScale = bossVisualScale(catalog);
    const boss = this.createEnemy(((catalog?.spriteBase as EnemyType) || bossType) as EnemyType, cx, cy, room.id, {
      entityClass: 'boss',
      ...(this.campaignBossKey ? { catalogKey: this.campaignBossKey } : {}),
      ...(this.campaignAct !== null ? { campaignAct: this.campaignAct } : {}),
      ...(catalog
        ? {
            name: catalog.name,
            hpOverride: catalog.base.hp,
            speedOverride: catalog.base.speed,
            radiusOverride: Math.round(catalog.base.radius * bossCollisionRadiusMult(visualScale)),
          }
        : {}),
      ...(catalog ? { scaleMult: visualScale } : {}),
    });
    boss.stateTimer = 1.65; // dramatic entrance synced with boss intro splash
    if (catalog) {
      this.bossCatalogByKey.set(boss.id, catalog);
      this.bossPatterns.set(boss.id, initBossPatternRuntime());
    }
  }

  /** V1-Playtest-Fix: Boss 专属视觉层运行态（惰性建）。 */
  private ensureBossFx(id: number): {
    trail: Array<{ x: number; y: number; life: number }>;
    trailTick: number;
    telegraph: BossTelegraphFx | null;
    quote: { text: string; until: number } | null;
    pulse: number;
  } {
    let fx = this.bossFx.get(id);
    if (!fx) {
      fx = { trail: [], trailTick: 0, telegraph: null, quote: null, pulse: 0 };
      this.bossFx.set(id, fx);
    }
    return fx;
  }

  private findSafeSpawnInRoom(room: RoomDef): { x: number; y: number } {
    for (let attempt = 0; attempt < 25; attempt++) {
      const x = (room.tx + 1.5 + Math.random() * (room.tw - 3)) * TILE_SIZE;
      const y = (room.ty + 1.5 + Math.random() * (room.th - 3)) * TILE_SIZE;
      if (Math.hypot(x - this.player.x, y - this.player.y) < 95) continue;
      if (this.collidesWithSolidProp(x, y, 14)) continue;
      return { x, y };
    }
    return {
      x: (room.tx + room.tw / 2) * TILE_SIZE,
      y: (room.ty + room.th / 2) * TILE_SIZE,
    };
  }

  /** E2 spawn overrides (entity classes — entities/classes.ts + bossCatalog). */
  private createEnemy(
    type: EnemyType,
    x: number,
    y: number,
    roomId: number,
    spawnOpts: {
      entityClass?: EntityClass;
      npcId?: string;
      catalogKey?: string;
      campaignAct?: number;
      name?: string;
      affixes?: string[];
      scaleMult?: number;
      hpMul?: number;
      speedMul?: number;
      hpOverride?: number;
      speedOverride?: number;
      radiusOverride?: number;
      mobId?: string;
      behaviorId?: Vol1BehaviorId;
      projectileStyle?: Vol1ProjectileStyle;
      mobColor?: string;
    } = {},
  ): EnemyEntity {
    const scale = 1 + this.floorIndex * 0.14;
    const configs: Record<EnemyType, { name: string; hp: number; speed: number; radius: number; isBoss: boolean }> = {
      goblin_grunt: { name: 'Goblin Grunt', hp: 24, speed: 88, radius: 11, isBoss: false },
      goblin_sniper: { name: 'Goblin Marksman', hp: 22, speed: 62, radius: 11, isBoss: false },
      bone_knight: { name: 'Bone Knight', hp: 38, speed: 94, radius: 12, isBoss: false },
      flame_imp: { name: 'Flame Imp', hp: 30, speed: 78, radius: 11, isBoss: false },
      frost_mage: { name: 'Frost Mage', hp: 34, speed: 66, radius: 11, isBoss: false },
      cursed_turret: { name: 'Cursed Turret', hp: 46, speed: 0, radius: 13, isBoss: false },
      slime_bomber: { name: 'Slime Bomber', hp: 28, speed: 84, radius: 12, isBoss: false },
      citadel_heavy: { name: 'Citadel Heavy', hp: 62, speed: 56, radius: 14, isBoss: false },
      boss_warden: { name: 'THE IRON WARDEN', hp: 520, speed: 68, radius: 24, isBoss: true },
      boss_archlich: { name: 'CRYO ARCHLICH', hp: 700, speed: 74, radius: 24, isBoss: true },
      boss_overlord: { name: 'CRIMSON OVERLORD', hp: 900, speed: 82, radius: 25, isBoss: true },
      // V1-Tier1: 22 位精绘角色专属视觉键。NPC：无 AI/免伤，数值仅占位；
      // Boss：hp/speed/radius 恒被 bossCatalog base 的 spawnOpts 覆盖
      //（spawnBoss / spawnHiddenBoss / rush），isBoss 保证死亡结算走 Boss 链。
      npc_vigil: { name: 'Vigil Wraith', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_archivist: { name: 'Archivist Matthew', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_quartermaster: { name: 'Quartermaster Wraith', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_mera: { name: 'Mera', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_kaelen: { name: 'Kaelen', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_brokenshield: { name: 'Brokenshield', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_courier: { name: "Aria's Courier", hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_darian_echo: { name: 'Darian (Echo)', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_lampwright_talk: { name: 'Lampwright Silas', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_blacksmith: { name: 'Tol the Blacksmith', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_aria: { name: 'Aria (Echo)', hp: 64, speed: 0, radius: 12, isBoss: false },
      npc_peddler: { name: 'Maude the Peddler', hp: 64, speed: 0, radius: 12, isBoss: false },
      boss_act01_otto: { name: 'GATEWARDEN OTTO', hp: 500, speed: 58, radius: 22, isBoss: true },
      boss_act02_twinfang: { name: 'TWINFANG', hp: 535, speed: 84, radius: 20, isBoss: true },
      boss_act03_shade: { name: 'THE NAMELESS SHADE', hp: 570, speed: 62, radius: 21, isBoss: true },
      boss_act04_rin: { name: 'WARDEN-CAPTAIN RIN', hp: 605, speed: 70, radius: 21, isBoss: true },
      boss_act05_cagemaster: { name: 'CAGE-MASTER', hp: 640, speed: 34, radius: 23, isBoss: true },
      boss_act06_hall: { name: 'HALL THE OATHBREAKER', hp: 675, speed: 56, radius: 24, isBoss: true },
      boss_act07_deacon: { name: 'DEACON SILENCE', hp: 710, speed: 60, radius: 21, isBoss: true },
      boss_act08_ironvisage: { name: 'IRON-VISAGE WARDEN', hp: 740, speed: 64, radius: 23, isBoss: true },
      boss_act10_lampwright: { name: 'THE LAMPWRIGHT OF COLDTIDE', hp: 780, speed: 66, radius: 22, isBoss: true },
    };

    const cfg = configs[type];
    let maxHp =
      spawnOpts.hpOverride !== undefined
        ? Math.round(spawnOpts.hpOverride)
        : cfg.isBoss
          ? cfg.hp
          : Math.round(cfg.hp * scale * (spawnOpts.hpMul ?? 1));
    // V1-D 誓约敌血阶梯（story npc 不吃誓约；Boss 的 hpOverride 也吃）。
    if (spawnOpts.entityClass !== 'npc' && this.runOathLevel > 0) {
      maxHp = Math.round(maxHp * oathLevelDef(this.runOathLevel).enemyHpMult);
    }
    const speed = Math.round(spawnOpts.speedOverride ?? cfg.speed * (spawnOpts.speedMul ?? 1));
    const radius = spawnOpts.radiusOverride ?? cfg.radius * (spawnOpts.scaleMult ?? 1);

    const enemy: EnemyEntity = {
      id: this.nextEntityId++,
      type,
      // V2-A: entityClass 'boss' wins over the base-rig isBoss flag — catalog
      // bosses with non-boss sprite rigs (vol-2/3 spriteBases like frost_mage)
      // must die as bosses (act clear / rewards / hidden victory paths).
      isBoss:
        spawnOpts.entityClass === 'boss'
          ? true
          : spawnOpts.entityClass === 'npc'
            ? false
            : cfg.isBoss,
      name: spawnOpts.name ?? cfg.name,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: maxHp,
      maxHp,
      speed,
      facing: 1,
      state: 'spawning',
      stateTimer: cfg.isBoss ? 1.5 : 0.65,
      attackCooldown: 0.9 + Math.random() * 0.7,
      patternIndex: 0,
      aimAngle: 0,
      targetX: x,
      targetY: y,
      hitFlash: 0,
      slowTimer: 0,
      poisonTimer: 0,
      poisonTick: 0,
      animTime: Math.random() * 10,
      walkPhase: Math.random() * Math.PI * 2,
      moveBlend: 0,
      attackAnim: 0,
      prevStepSign: 1,
      roomId,
      enraged: false,
      entityClass: spawnOpts.entityClass ?? (cfg.isBoss ? 'boss' : 'enemy'),
      ...(spawnOpts.affixes ? { affixes: spawnOpts.affixes } : {}),
      ...(spawnOpts.scaleMult !== undefined ? { scaleMult: spawnOpts.scaleMult } : {}),
      ...(spawnOpts.catalogKey ? { catalogKey: spawnOpts.catalogKey } : {}),
      ...(spawnOpts.campaignAct !== undefined ? { campaignAct: spawnOpts.campaignAct } : {}),
      ...(spawnOpts.npcId ? { npcId: spawnOpts.npcId } : {}),
      ...(spawnOpts.mobId ? { mobId: spawnOpts.mobId } : {}),
      ...(spawnOpts.behaviorId ? { behaviorId: spawnOpts.behaviorId } : {}),
      ...(spawnOpts.projectileStyle ? { projectileStyle: spawnOpts.projectileStyle } : {}),
      ...(spawnOpts.mobColor ? { mobColor: spawnOpts.mobColor } : {}),
    };

    // V1-B daily 'mod:enemySpeed': factor-tinted move speed (whole spawn set).
    if (this.dailyFactors) enemy.speed = Math.round(enemy.speed * this.dailyParams.enemySpeedMult);
    this.enemies.push(enemy);
    this.spawnBurst(x, y, cfg.isBoss ? this.floor.biome.accent : '#c084fc', cfg.isBoss ? 22 : 8, 85);
    return enemy;
  }

  /* ----------------- E2 entity classes: elite / npc mounts ----------------- */

  /** Vol 1 Bestiary spawner: instantiates 1 of 90 story-bound mobs (normal or elite). */
  private spawnVol1Mob(def: Vol1MobDef, x: number, y: number, roomId: number, isElite: boolean): EnemyEntity {
    const segBonus = this.campaignSegment ? 1 + (this.campaignSegment - 1) * 0.12 : 1;
    const baseHp = Math.round(def.hp * segBonus);
    const locName = getLanguage() === 'zh' ? def.name.zh : def.name.en;
    if (!isElite) {
      return this.createEnemy(def.fallbackType, x, y, roomId, {
        entityClass: 'enemy',
        campaignAct: def.act,
        name: locName,
        hpOverride: baseHp,
        speedOverride: def.speed,
        radiusOverride: def.radius,
        mobId: def.id,
        behaviorId: def.behavior,
        projectileStyle: def.projectileStyle,
        mobColor: def.accentColor,
      });
    }
    const { min, max } = eliteAffixRangeForVolume('catacombs');
    const affixes = rollEliteAffixes(Math.random, min, max);
    const scaleMult = eliteScaleMult();
    const e = this.createEnemy(def.fallbackType, x, y, roomId, {
      entityClass: 'elite',
      campaignAct: def.act,
      affixes,
      scaleMult,
      hpOverride: Math.round(baseHp * 1.45 * eliteHpMult(affixes)),
      speedOverride: Math.round(def.speed * eliteSpeedMult(affixes)),
      radiusOverride: Math.round(def.radius * scaleMult),
      name: locName,
      mobId: def.id,
      behaviorId: def.behavior,
      projectileStyle: def.projectileStyle,
      mobColor: def.accentColor,
    });
    // V1-Combat-Juice: vol-1 mob elites get the bilingual `★ 名 [首词缀]`
    // plate (pure formatter, vol-1 only — legacy elites keep `· Suffix`).
    e.name = formatVol1EliteNameplate(e.name, affixes, getLanguage() === 'zh' ? 'zh' : 'en');
    this.spawnShockwave(e.x, e.y, 44, '#fbbf24', 0.36, 3);
    return e;
  }

  /** Elite variant: 1.25–1.35× scale, volume-based 1–2 strong affixes (E2-b), gold visuals. */
  private spawnElite(type: EnemyType, x: number, y: number, roomId: number): EnemyEntity {
    // E2-b balance: 卷一 elites roll 1 affix, 卷二 1–2, 卷三 2; classic
    // dungeon runs (no campaign act) use the default 1–2 range.
    const volume = this.campaignAct !== null ? actConfig(this.campaignAct)?.volume : undefined;
    const { min, max } = eliteAffixRangeForVolume(volume);
    const affixes = rollEliteAffixes(Math.random, min, max);
    const e = this.createEnemy(type, x, y, roomId, {
      entityClass: 'elite',
      affixes,
      scaleMult: eliteScaleMult(),
      hpMul: eliteHpMult(affixes),
      speedMul: eliteSpeedMult(affixes),
    });
    // V1-A screenshot pass: nameplate carries the PRIMARY affix
    // (★ Bone Knight · Swift / ★ 骸骨骑士·迅捷).
    e.name = eliteNameplate(e.name, affixes, getLanguage() === 'zh' ? 'zh' : 'en');
    this.spawnShockwave(e.x, e.y, 42, '#fbbf24', 0.35, 3);
    return e;
  }

  /** Story npc (non-hostile): bubbles, [E] interact → cutscene (App wires). */
  public spawnNpc(npcId: string, x: number, y: number, roomId: number = 0): boolean {
    const def = anyNpcDef(npcId);
    if (!def) return false;
    const e = this.createEnemy(def.spriteBase as EnemyType, x, y, roomId, {
      entityClass: 'npc',
      npcId,
      name: getLanguage() === 'zh' ? def.name.zh : def.name.en,
    });
    e.state = 'idle';
    e.stateTimer = 0;
    e.attackCooldown = Number.MAX_SAFE_INTEGER;
    e.bubble = '…';
    e.bubbleTimer = 0;
    return true;
  }

  /** Nearest in-range npc for [E] interact, or null. */
  private findNearestNpc(): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      if (e.entityClass !== 'npc' || !e.npcId) continue;
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    const def = best ? anyNpcDef(best.npcId!) : undefined;
    return best && def && bestD <= def.interactRange ? best : null;
  }

  private onRoomCleared(room: RoomDef) {
    const cx = (room.tx + room.tw / 2) * TILE_SIZE;
    const cy = (room.ty + room.th / 2) * TILE_SIZE;

    // V1-D Boss Rush：连战房不清出出口门/宝箱（补给只在第 5 位 Boss 后）。
    if (this.bossRush && room.type === 'boss') {
      // no portal / boss chest — the rush keeps moving
    } else if (room.type === 'portal' || room.type === 'boss') {
      this.floor.props.push({
        id: this.nextEntityId++ + 50000,
        type: 'portal_exit',
        x: cx,
        y: cy - 16,
        w: 44,
        h: 44,
        hp: 9999,
        maxHp: 9999,
        solid: false,
        destructible: false,
        hitFlash: 0,
        label: this.campaignAct !== null ? 'ACT CLEAR' : this.floorIndex + 1 >= STAGES.length ? 'CLAIM VICTORY' : 'DESCEND PORTAL',
        interactAction: 'next_floor',
        roomId: room.id,
      });

      if (room.type === 'boss') {
        this.floor.props.push({
          id: this.nextEntityId++ + 60000,
          type: 'chest',
          x: cx,
          y: cy + 54,
          w: 32,
          h: 24,
          hp: 9999,
          maxHp: 9999,
          solid: true,
          destructible: false,
          hitFlash: 0,
          label: 'BOSS CHEST',
          interactAction: 'open_chest',
          roomId: room.id,
          opened: false,
        });
      }
    } else if (room.type === 'combat') {
      if (Math.random() < 0.35) {
        this.spawnPickup('heart', cx, cy, 2);
      } else {
        this.spawnPickup('energy', cx, cy, 35);
      }
    }
  }

  private updateEnemies(dt: number) {
    // Ambient arcane sparkle particles around Merchant NPC
    for (const prop of this.floor.props) {
      if (prop.type === 'merchant_npc' && Math.random() < dt * 7) {
        this.particles.push({
          x: prop.x + (Math.random() - 0.5) * 26,
          y: prop.y + (Math.random() - 0.5) * 18 - 6,
          vx: (Math.random() - 0.5) * 10,
          vy: -12 - Math.random() * 14,
          size: 2,
          color: Math.random() < 0.55 ? '#c084fc' : '#fde047',
          life: 0.75,
          maxLife: 0.75,
          fade: true,
        });
      }
    }

    for (const e of [...this.enemies]) {
      e.animTime += dt * 6;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if ((e.attackAnim ?? 0) > 0) e.attackAnim = Math.max(0, (e.attackAnim ?? 0) - dt * 3.8);

      if (e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        e.poisonTick -= dt;
        if (e.poisonTick <= 0) {
          e.poisonTick = this.build.poisonTickInterval();
          // relic_plague_vial: each stack +12% tick damage (max 5)
          const stacks = this.poisonAmpStacks.get(e.id) || 0;
          this.damageEnemy(e, Math.max(1, Math.round(4 * (1 + stacks * 0.12))), false, 0, 0, true);
          this.spawnBurst(e.x, e.y, '#4ade80', 3, 40);
          if (e.hp <= 0) continue;
        }
      }

      if (e.state === 'spawning') {
        e.stateTimer -= dt;
        if (Math.random() < dt * 16) {
          const ang = Math.random() * Math.PI * 2;
          const r = e.radius * 1.1;
          this.particles.push({
            x: e.x + Math.cos(ang) * r,
            y: e.y + Math.sin(ang) * r,
            vx: -Math.cos(ang) * 28,
            vy: -Math.sin(ang) * 28 - 10,
            size: e.isBoss ? 3 : 2,
            color: e.isBoss ? this.floor.biome.accent : '#c084fc',
            life: 0.35,
            maxLife: 0.35,
            fade: true,
          });
        }
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          this.spawnShockwave(e.x, e.y, e.isBoss ? 52 : 24, e.isBoss ? this.floor.biome.accent : '#c084fc', 0.25, 2.5);
        }
        continue;
      }

      const oldX = e.x;
      const oldY = e.y;

      // E2 story npc: non-hostile — no AI, no contact, bubble only
      if (e.entityClass === 'npc') {
        const def = anyNpcDef(e.npcId ?? '');
        if (def) {
          e.bubbleTimer = Math.max(0, (e.bubbleTimer ?? 0) - dt);
          const d = Math.hypot(this.player.x - e.x, this.player.y - e.y);
          e.bubble = npcBubbleState(def, d, false);
        }
        continue;
      }

      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const angleToPlayer = Math.atan2(dy, dx);
      e.facing = dx >= 0 ? 1 : -1;

      // M2: deep_chill strength × M5-B frost surge (envSurgeMult = 1 when off)
      const speedMult = (e.slowTimer > 0 ? this.build.chillSpeedFactor() : 1) * this.envSurgeMult;

      // E2 catalog boss: data-driven phases/patterns (bossCatalog.ts) — no legacy AI
      if (e.catalogKey) {
        const entry = this.bossCatalogByKey.get(e.id);
        const rt = this.bossPatterns.get(e.id);
        if (entry && rt) {
          runBossPatterns(entry, dt, rt, {
            boss: () => e,
            playerPos: () => ({ x: this.player.x, y: this.player.y }),
            playerRadius: () => this.player.radius,
            spawnBullet: (x, y, ang, speed, damage, color, radius, kind) =>
              this.spawnEnemyBullet(
                x,
                y,
                ang,
                speed,
                damage,
                color,
                radius,
                kind === 'needle' ? 'enemy_needle' : kind === 'fire' ? 'enemy_fire' : kind === 'ice' ? 'enemy_ice_scythe' : 'enemy_orb',
                0,
                'boss',
              ),
            summon: (type, sx, sy) => {
              if (this.enemies.length < 14) this.createEnemy(type as EnemyType, sx, sy, e.roomId);
            },
            damagePlayer: (amount) => this.damagePlayer(amount + oathDamageBonus(this.runOathLevel, 'boss')),
            onPhaseChange: (phaseIdx) => {
              this.spawnShockwave(e.x, e.y, 90, entry.accentColor, 0.45, 5);
              e.enraged = phaseIdx >= entry.phases.length - 1;
              // V1-Playtest-Fix: 转阶段演出 — 环状冲击波 + 轻震屏（尊重
              // settings.screenShake）+ 霸体闪白 + 阶段台词气泡。
              this.spawnShockwave(e.x, e.y, 130, '#fde047', 0.55, 7);
              if (this.screenShakeEnabled()) this.shakeMag = Math.max(this.shakeMag, 5);
              e.hitFlash = Math.max(e.hitFlash, 0.35);
              const fx = this.ensureBossFx(e.id);
              fx.pulse = 1.6;
              const phaseLabel = entry.phases[phaseIdx]?.label;
              if (phaseLabel) {
                fx.quote = {
                  text: getLanguage() === 'zh' ? phaseLabel.zh : phaseLabel.en,
                  until: this.worldTime + 2.2,
                };
              }
            },
            // V1-Playtest-Fix: 进攻前 0.45s 红金色地面预警（冲锋/弹幕环/弹墙/瞄准/螺旋）。
            onTelegraph: (step: BossPatternStep, sec: number) => {
              const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
              this.ensureBossFx(e.id).telegraph = {
                kind: step.kind,
                angle,
                timeLeft: sec,
                total: sec,
                accent: entry.accentColor,
              };
            },
          });
          // Gentle approach drift between charges (arenas are open rooms)
          if (rt.chargeLeft <= 0 && dist > 150) {
            e.x += (dx / dist) * entry.base.speed * 0.45 * speedMult * dt;
            e.y += (dy / dist) * entry.base.speed * 0.45 * speedMult * dt;
          }
          // V1-Playtest-Fix: 冲锋残影拖尾采样（chargeLeft > 0 时每 0.03s 一帧）。
          if (rt.chargeLeft > 0) {
            const fx = this.ensureBossFx(e.id);
            fx.trailTick -= dt;
            if (fx.trailTick <= 0) {
              fx.trailTick = 0.03;
              fx.trail.push({ x: e.x, y: e.y, life: 0.28 });
              if (fx.trail.length > 24) fx.trail.shift();
            }
          }
          const bossFx = this.bossFx.get(e.id);
          if (bossFx) {
            for (const g of bossFx.trail) g.life -= dt;
            bossFx.trail = bossFx.trail.filter((g) => g.life > 0);
            if (bossFx.telegraph) {
              bossFx.telegraph.timeLeft -= dt;
              if (bossFx.telegraph.timeLeft <= 0) bossFx.telegraph = null;
            }
            if (bossFx.pulse > 0) bossFx.pulse = Math.max(0, bossFx.pulse - dt);
          }
        }
        continue;
      }

      // E2 elites: frenzy enrage + barrage periodic volley
      if (e.entityClass === 'elite') {
        const below = eliteEnrageBelow(e.affixes ?? []);
        if (below !== null && !e.enraged && e.hp <= e.maxHp * below) {
          e.enraged = true;
          e.speed = Math.round(e.speed * 1.22);
          this.spawnShockwave(e.x, e.y, 48, '#f43f5e', 0.35, 3);
        }
        const extra = eliteExtraBullets(e.affixes ?? []);
        if (extra > 0 && e.attackCooldown <= 0 && dist < 460) {
          for (let i = 0; i < extra; i++) {
            this.spawnEnemyBullet(e.x, e.y, angleToPlayer + (i - (extra - 1) / 2) * 0.22, 235, 1, '#fbbf24', 4, 'enemy_needle', 0, e.entityClass);
          }
          e.attackCooldown = 1.7;
        }
      }

      // Ambient elemental & aura particles for NPCs & Bosses
      if ((e.type === 'flame_imp' || e.type === 'boss_overlord') && Math.random() < dt * (e.isBoss ? 14 : 7)) {
        this.particles.push({
          x: e.x + (Math.random() - 0.5) * e.radius * 1.4,
          y: e.y - 4 + (Math.random() - 0.5) * e.radius,
          vx: (Math.random() - 0.5) * 18,
          vy: -20 - Math.random() * 24,
          size: e.isBoss ? 2.8 : 2,
          color: Math.random() < 0.5 ? '#fde047' : '#f97316',
          life: 0.55,
          maxLife: 0.55,
          fade: true,
        });
      } else if ((e.type === 'frost_mage' || e.type === 'boss_archlich') && Math.random() < dt * (e.isBoss ? 12 : 6)) {
        this.particles.push({
          x: e.x + (Math.random() - 0.5) * e.radius * 1.6,
          y: e.y + (Math.random() - 0.5) * e.radius,
          vx: (Math.random() - 0.5) * 14,
          vy: -8 - Math.random() * 14,
          size: e.isBoss ? 2.5 : 1.8,
          color: Math.random() < 0.5 ? '#e0f2fe' : '#38bdf8',
          life: 0.65,
          maxLife: 0.65,
          fade: true,
        });
      } else if (e.type === 'cursed_turret' && Math.random() < dt * (e.state === 'windup' ? 16 : 5)) {
        this.particles.push({
          x: e.x + (Math.random() - 0.5) * 16,
          y: e.y - 8 + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 16,
          vy: -14 - Math.random() * 16,
          size: 2,
          color: Math.random() < 0.5 ? '#f5d0fe' : '#a855f7',
          life: 0.45,
          maxLife: 0.45,
          fade: true,
        });
      } else if (e.type === 'slime_bomber' && Math.random() < dt * (dist < 75 ? 14 : 4)) {
        this.particles.push({
          x: e.x + (Math.random() - 0.5) * 12,
          y: e.y + 4,
          vx: (Math.random() - 0.5) * 20,
          vy: -14 - Math.random() * 18,
          size: 2,
          color: dist < 75 && Math.random() < 0.55 ? '#ef4444' : '#4ade80',
          life: 0.38,
          maxLife: 0.38,
          fade: true,
        });
      } else if (e.type === 'boss_warden' && e.enraged && Math.random() < dt * 13) {
        this.particles.push({
          x: e.x + (Math.random() - 0.5) * 26,
          y: e.y - 10,
          vx: (Math.random() - 0.5) * 24,
          vy: -26 - Math.random() * 24,
          size: 2.6,
          color: Math.random() < 0.5 ? '#fde047' : '#ef4444',
          life: 0.5,
          maxLife: 0.5,
          fade: true,
        });
      }

      if (e.isBoss) {
        this.updateBossAI(e, dt, dist, angleToPlayer, speedMult);
      } else {
        e.attackCooldown -= dt;

        if (e.state === 'windup') {
          e.stateTimer -= dt;
          if ((e.type === 'goblin_sniper' || e.behaviorId === 'sniper_line') && e.stateTimer > 0.25) {
            e.aimAngle = angleToPlayer;
          }
          if (e.stateTimer <= 0) {
            if (e.behaviorId) {
              this.executeVol1MobAttack(e, angleToPlayer);
            } else {
              this.executeEnemyAttack(e, angleToPlayer);
            }
            if (e.state === 'windup') {
              e.state = 'chase';
            }
          }
        } else if (e.state === 'charge') {
          e.stateTimer -= dt;
          this.moveWithCollision(
            e,
            Math.cos(e.aimAngle) * e.speed * 2.5 * speedMult * dt,
            Math.sin(e.aimAngle) * e.speed * 2.5 * speedMult * dt
          );
          if (Math.random() < 0.55) {
            this.particles.push({
              x: e.x,
              y: e.y + 10,
              vx: -Math.cos(e.aimAngle) * 30 + (Math.random() - 0.5) * 14,
              vy: -Math.sin(e.aimAngle) * 30 - 6,
              size: 2.2,
              color: e.mobColor ?? '#cbd5e1',
              life: 0.24,
              maxLife: 0.24,
              fade: true,
            });
          }
          if (dist < e.radius + this.player.radius + 4) {
            this.damagePlayer(1 + oathDamageBonus(this.runOathLevel, e.entityClass));
          }
          if (e.stateTimer <= 0) {
            e.state = 'chase';
          }
        } else {
          const isVol1Ranged =
            e.behaviorId === 'sniper_line' ||
            e.behaviorId === 'lob_pool' ||
            e.behaviorId === 'homing_arc' ||
            e.behaviorId === 'support_buff' ||
            e.behaviorId === 'summon_adds' ||
            e.behaviorId === 'spiral_volley' ||
            e.behaviorId === 'boomerang_axe';
          const isSuicide = e.type === 'slime_bomber' || e.behaviorId === 'suicide_burst';
          const isMeleeContact =
            e.behaviorId === 'slash_rush' ||
            e.behaviorId === 'shield_bash' ||
            e.behaviorId === 'wall_charge' ||
            e.behaviorId === 'blink_backstab' ||
            e.type === 'goblin_grunt' ||
            e.type === 'bone_knight';

          if (e.speed > 0) {
            let moveDirX = dx / dist;
            let moveDirY = dy / dist;
            if ((e.type === 'goblin_sniper' || e.type === 'frost_mage' || e.type === 'flame_imp' || isVol1Ranged) && dist < 135) {
              moveDirX = -dy / dist;
              moveDirY = dx / dist;
            }
            this.moveWithCollision(e, moveDirX * e.speed * speedMult * dt, moveDirY * e.speed * speedMult * dt);
          }

          if ((isMeleeContact || isSuicide) && dist < e.radius + this.player.radius + 2) {
            if (isSuicide) {
              this.triggerExplosion(e.x, e.y, 64, 2, false);
              e.hp = 0;
              this.killEnemy(e);
              continue;
            } else {
              this.damagePlayer(1 + oathDamageBonus(this.runOathLevel, e.entityClass));
            }
          }

          if (e.attackCooldown <= 0) {
            e.aimAngle = angleToPlayer;
            if (e.behaviorId) {
              const mobDef = e.mobId ? VOL1_MOB_BY_ID[e.mobId] : undefined;
              const baseCd = mobDef?.cooldown ?? 1.8;
              if (e.behaviorId === 'sniper_line') {
                e.state = 'windup';
                e.stateTimer = 0.72;
                e.attackCooldown = baseCd;
              } else if (
                (e.behaviorId === 'slash_rush' || e.behaviorId === 'shield_bash' || e.behaviorId === 'wall_charge') &&
                dist < 210
              ) {
                e.state = 'windup';
                e.stateTimer = 0.34;
                e.attackCooldown = baseCd;
              } else if (!isSuicide) {
                e.state = 'windup';
                e.stateTimer = 0.34;
                e.attackCooldown = baseCd + Math.random() * 0.45;
              }
            } else if (e.type === 'goblin_sniper') {
              e.state = 'windup';
              e.stateTimer = 0.72;
              e.attackCooldown = 2.3;
            } else if (e.type === 'bone_knight' && dist < 170) {
              e.state = 'windup';
              e.stateTimer = 0.35;
              e.attackCooldown = 2.1;
            } else if (e.type !== 'slime_bomber') {
              e.state = 'windup';
              e.stateTimer = 0.32;
              e.attackCooldown =
                e.type === 'cursed_turret' ? 1.55 : e.type === 'citadel_heavy' ? 1.9 : 1.8 + Math.random() * 0.6;
            }
          }
        }
      }

      // Compute true realized velocity & bipedal gait kinematics for every enemy/boss
      const rvx = (e.x - oldX) / Math.max(0.0001, dt);
      const rvy = (e.y - oldY) / Math.max(0.0001, dt);
      e.vx = rvx;
      e.vy = rvy;
      const rSpd = Math.hypot(rvx, rvy);
      const targetBlend = e.speed > 0 ? Math.min(1, rSpd / Math.max(12, e.speed * 0.4)) : 0;
      e.moveBlend = (e.moveBlend ?? 0) + (targetBlend - (e.moveBlend ?? 0)) * Math.min(1, dt * 10);

      if (rSpd > 5) {
        const strideDiv = e.isBoss ? 17.5 : 10.8;
        e.walkPhase = (e.walkPhase ?? 0) + (rSpd / strideDiv) * dt;

        // Heavy footstep dust puffs on exact foot-plant moments!
        if (e.type === 'citadel_heavy' || e.type === 'boss_warden' || e.type === 'boss_overlord') {
          const stepSign = Math.cos(e.walkPhase) >= 0 ? 1 : -1;
          if (stepSign !== (e.prevStepSign ?? 1) && (e.moveBlend ?? 0) > 0.35) {
            e.prevStepSign = stepSign;
            this.spawnBurst(e.x, e.y + (e.isBoss ? 24 : 14), '#94a3b8', e.isBoss ? 5 : 2, e.isBoss ? 55 : 32);
            if (e.isBoss) {
              this.shakeMag = Math.max(this.shakeMag, 1.3);
            }
          }
        }
      }
    }
  }

  /** Vol 1 Bestiary: 16 distinct attack behaviors + 14 projectile visual styles. */
  private executeVol1MobAttack(e: EnemyEntity, angleToPlayer: number) {
    e.attackAnim = 1.0;
    const style = e.projectileStyle ?? 'iron_bolt';
    const col = e.mobColor ?? '#f97316';
    const beh = e.behaviorId ?? 'slash_rush';
    // V1-Combat-Juice: per-behavior attack sfx (≥75ms global throttle inside,
    // obeys sfxVolume + mute). Plays at windup release, matching the visual.
    audio.mobAttack(beh);
    const ang = beh === 'sniper_line' ? e.aimAngle : angleToPlayer;

    switch (beh) {
      case 'slash_rush': {
        e.state = 'charge';
        e.stateTimer = 0.28;
        e.aimAngle = ang;
        this.spawnBurst(e.x, e.y + 6, col, 6, 85);
        this.spawnEnemyBullet(e.x, e.y, ang, 220, 1, col, 5, 'enemy_orb', 0, e.entityClass, style, { maxLife: 0.9 });
        break;
      }
      case 'shield_bash': {
        e.state = 'charge';
        e.stateTimer = 0.34;
        e.aimAngle = ang;
        this.spawnShockwave(e.x, e.y, 30, col, 0.22, 2.5);
        for (let i = -1; i <= 1; i++) {
          this.spawnEnemyBullet(e.x, e.y, ang + i * 0.26, 200, 1, col, 5, 'enemy_orb', 0, e.entityClass, style, { maxLife: 1.4 });
        }
        break;
      }
      case 'wall_charge': {
        e.state = 'charge';
        e.stateTimer = 0.42;
        e.aimAngle = ang;
        this.spawnBurst(e.x, e.y + 8, col, 9, 105);
        break;
      }
      case 'spread_3': {
        for (let i = -1; i <= 1; i++) {
          this.spawnEnemyBullet(e.x, e.y, ang + i * 0.24, 215, 1, col, 5, 'enemy_orb', 0, e.entityClass, style);
        }
        break;
      }
      case 'sniper_line': {
        const mx = e.x + Math.cos(ang) * 14;
        const my = e.y + Math.sin(ang) * 14;
        this.muzzleFlashes.push({ x: mx, y: my, angle: ang, color: col, life: 0.09, maxLife: 0.09, size: 8 });
        this.spawnEnemyBullet(mx, my, ang, 395, 2, col, 5, 'enemy_needle', 0, e.entityClass, style);
        break;
      }
      case 'lob_pool': {
        const isFire = style === 'oil_bomb' || style === 'ember_flame';
        this.spawnEnemyBullet(e.x, e.y, ang, 175, 1, col, 6, isFire ? 'enemy_fire' : 'enemy_orb', 0, e.entityClass, style, {
          spawnPool: isFire ? 'fire' : 'poison',
          maxLife: 1.05,
        });
        break;
      }
      case 'boomerang_axe': {
        this.spawnEnemyBullet(e.x, e.y, ang, 255, 1, col, 7, 'enemy_orb', 0, e.entityClass, style, {
          boomerang: true,
          originX: e.x,
          originY: e.y,
          returnTimer: 0.48,
          maxLife: 2.2,
        });
        break;
      }
      case 'ring_8': {
        this.spawnShockwave(e.x, e.y, 38, col, 0.26, 2.5);
        const off = (e.patternIndex++ % 2) * (Math.PI / 8);
        for (let i = 0; i < 8; i++) {
          this.spawnEnemyBullet(e.x, e.y, off + (i * Math.PI * 2) / 8, 185, 1, col, 5, 'enemy_orb', 0, e.entityClass, style);
        }
        break;
      }
      case 'spiral_volley': {
        const base = (e.patternIndex++ * 0.55) + ang;
        for (let i = 0; i < 6; i++) {
          this.spawnEnemyBullet(e.x, e.y, base + (i * Math.PI * 2) / 6, 175, 1, col, 5, 'enemy_ice_scythe', 0.55, e.entityClass, style);
        }
        break;
      }
      case 'blink_backstab': {
        this.spawnBurst(e.x, e.y, col, 8, 90);
        const behindAng = angleToPlayer;
        const tx = this.player.x + Math.cos(behindAng) * 58;
        const ty = this.player.y + Math.sin(behindAng) * 58;
        if (!this.isSolidTileAt(tx, ty)) {
          e.x = tx;
          e.y = ty;
        }
        this.spawnShockwave(e.x, e.y, 30, col, 0.22, 2);
        const atkAng = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        this.spawnEnemyBullet(e.x, e.y, atkAng - 0.18, 235, 1, col, 5, 'enemy_needle', 0, e.entityClass, style);
        this.spawnEnemyBullet(e.x, e.y, atkAng + 0.18, 235, 1, col, 5, 'enemy_needle', 0, e.entityClass, style);
        break;
      }
      case 'suicide_burst': {
        this.triggerExplosion(e.x, e.y, 64, 2, false);
        e.hp = 0;
        this.killEnemy(e);
        break;
      }
      case 'cross_turret': {
        this.spawnShockwave(e.x, e.y - 4, 28, col, 0.22, 2);
        const off = (e.patternIndex++ * 0.42);
        for (let i = 0; i < 4; i++) {
          this.spawnEnemyBullet(e.x, e.y, off + (i * Math.PI) / 2, 185, 1, col, 5, 'enemy_orb', 0, e.entityClass, style);
        }
        break;
      }
      case 'summon_adds': {
        const roomEnemies = this.enemies.filter((m) => m.roomId === e.roomId && m.entityClass !== 'npc');
        if (roomEnemies.length < 11 && e.campaignAct) {
          const addDef = pickVol1MobForAct(e.campaignAct);
          const sx = e.x + (Math.random() - 0.5) * 44;
          const sy = e.y + (Math.random() - 0.5) * 44;
          if (!this.isSolidTileAt(sx, sy)) {
            this.spawnVol1Mob(addDef, sx, sy, e.roomId, false);
            this.spawnShockwave(sx, sy, 26, col, 0.24, 2);
          }
        }
        this.spawnEnemyBullet(e.x, e.y, ang, 185, 1, col, 5, 'enemy_orb', 0, e.entityClass, style);
        break;
      }
      case 'support_buff': {
        this.spawnShockwave(e.x, e.y, 88, '#fde047', 0.35, 3);
        let buffed = 0;
        for (const ally of this.enemies) {
          if (ally.id === e.id || ally.roomId !== e.roomId || ally.entityClass === 'npc') continue;
          if (Math.hypot(ally.x - e.x, ally.y - e.y) <= 180) {
            ally.hp = Math.min(ally.maxHp, ally.hp + Math.max(4, Math.round(ally.maxHp * 0.15)));
            this.spawnBurst(ally.x, ally.y - 6, '#fde047', 4, 40);
            buffed++;
          }
        }
        if (buffed === 0) {
          this.spawnEnemyBullet(e.x, e.y, ang, 195, 1, col, 5, 'enemy_orb', 0, e.entityClass, style);
        }
        break;
      }
      case 'cone_spray': {
        for (let i = -2; i <= 2; i++) {
          this.spawnEnemyBullet(e.x, e.y, ang + i * 0.14, 230, 1, col, 5, 'enemy_fire', 0, e.entityClass, style, { maxLife: 1.15 });
        }
        break;
      }
      case 'homing_arc': {
        this.spawnEnemyBullet(e.x, e.y, ang - 0.28, 170, 1, col, 5, 'enemy_orb', 0, e.entityClass, style, { homing: true, maxLife: 2.5 });
        this.spawnEnemyBullet(e.x, e.y, ang + 0.28, 170, 1, col, 5, 'enemy_orb', 0, e.entityClass, style, { homing: true, maxLife: 2.5 });
        break;
      }
    }
  }

  private executeEnemyAttack(e: EnemyEntity, angleToPlayer: number) {
    e.attackAnim = 1.0;
    if (e.type === 'goblin_grunt') {
      this.spawnEnemyBullet(e.x, e.y, angleToPlayer, 210, 1, '#f97316', 4, 'enemy_orb', 0, e.entityClass);
      this.spawnBurst(e.x + Math.cos(angleToPlayer) * 10, e.y + Math.sin(angleToPlayer) * 10, '#fb923c', 4, 65);
    } else if (e.type === 'goblin_sniper') {
      const mx = e.x + Math.cos(e.aimAngle) * 14;
      const my = e.y + Math.sin(e.aimAngle) * 14;
      this.muzzleFlashes.push({
        x: mx,
        y: my,
        angle: e.aimAngle,
        color: '#ef4444',
        life: 0.08,
        maxLife: 0.08,
        size: 7,
      });
      this.spawnEnemyBullet(mx, my, e.aimAngle, 390, 2, '#ef4444', 5, 'enemy_needle', 0, e.entityClass);
    } else if (e.type === 'bone_knight') {
      e.state = 'charge';
      e.stateTimer = 0.35;
      e.aimAngle = angleToPlayer;
      this.spawnBurst(e.x, e.y + 8, '#e2e8f0', 7, 90);
    } else if (e.type === 'flame_imp') {
      this.spawnImpactFlash(e.x + Math.cos(angleToPlayer) * 10, e.y, '#fb923c', 12);
      for (let i = -1; i <= 1; i++) {
        this.spawnEnemyBullet(e.x, e.y, angleToPlayer + i * 0.24, 215, 1, '#f97316', 5, 'enemy_fire', 0, e.entityClass);
      }
    } else if (e.type === 'frost_mage') {
      this.spawnShockwave(e.x, e.y, 34, '#38bdf8', 0.28, 2.5);
      const count = 8;
      const offset = Math.random() * Math.PI;
      for (let i = 0; i < count; i++) {
        this.spawnEnemyBullet(e.x, e.y, offset + (i * Math.PI * 2) / count, 185, 1, '#38bdf8', 5, 'enemy_ice_scythe', 0, e.entityClass);
      }
    } else if (e.type === 'cursed_turret') {
      this.spawnShockwave(e.x, e.y - 4, 30, '#c084fc', 0.25, 2.5);
      e.patternIndex++;
      const offset = e.patternIndex * 0.38;
      for (let i = 0; i < 4; i++) {
        this.spawnEnemyBullet(e.x, e.y, offset + (i * Math.PI) / 2, 180, 1, '#c084fc', 5, 'enemy_orb', 0, e.entityClass);
      }
    } else if (e.type === 'citadel_heavy') {
      const mx = e.x + Math.cos(angleToPlayer) * 18;
      const my = e.y + Math.sin(angleToPlayer) * 18;
      this.muzzleFlashes.push({
        x: mx,
        y: my,
        angle: angleToPlayer,
        color: '#f97316',
        life: 0.09,
        maxLife: 0.09,
        size: 10,
      });
      for (let i = -2; i <= 2; i++) {
        this.spawnEnemyBullet(mx, my, angleToPlayer + i * 0.14, 240, 1, '#ef4444', 5, 'enemy_fire', 0, e.entityClass);
      }
    }
  }

  private updateBossAI(boss: EnemyEntity, dt: number, dist: number, angleToPlayer: number, speedMult: number) {
    if (!boss.bossPhase2Triggered && boss.hp <= boss.maxHp * 0.5) {
      boss.bossPhase2Triggered = true;
      boss.enraged = true;
      this.hitstopTimer = 0.065;
      this.shakeMag = 9;
      audio.bossIntro();
      this.addFloatingText(boss.x, boss.y - 40, 'ENRAGED!', '#ef4444', 1.4);
      this.spawnBurst(boss.x, boss.y, '#ef4444', 32, 190);
    }

    const phaseMult = boss.enraged ? 1.3 : 1;

    if (boss.state === 'charge') {
      boss.stateTimer -= dt;
      const spd = boss.speed * 3.5 * phaseMult * speedMult;
      this.moveWithCollision(boss, Math.cos(boss.aimAngle) * spd * dt, Math.sin(boss.aimAngle) * spd * dt);
      if (Math.random() < 0.7) {
        this.spawnBurst(boss.x, boss.y + 12, '#f59e0b', 2, 55);
      }
      if (dist < boss.radius + this.player.radius + 4) {
        this.damagePlayer(2 + oathDamageBonus(this.runOathLevel, boss.entityClass));
      }
      if (boss.stateTimer <= 0) {
        boss.state = 'chase';
        this.shakeMag = Math.max(this.shakeMag, 5.5);
        for (let i = 0; i < 10; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, (i * Math.PI * 2) / 10, 195, 1, '#f59e0b', 5, 'enemy_orb', 0, boss.entityClass);
        }
      }
      return;
    }

    if (boss.state === 'attack' && boss.type === 'boss_archlich') {
      const prevTick = Math.floor(boss.stateTimer / 0.17);
      boss.stateTimer -= dt;
      const nextTick = Math.floor(boss.stateTimer / 0.17);
      boss.attackAnim = Math.max(boss.attackAnim ?? 0, 0.75);
      if (nextTick < prevTick && boss.stateTimer > 0) {
        const arms = boss.enraged ? 8 : 6;
        const twist = (0.95 - boss.stateTimer) * 2.1;
        const base = boss.aimAngle + twist;
        const dir = boss.enraged && nextTick % 2 === 0 ? -0.78 : 0.78;
        for (let i = 0; i < arms; i++) {
          const ang = base + (i * Math.PI * 2) / arms;
          this.spawnEnemyBullet(
            boss.x + Math.cos(ang) * 16,
            boss.y - 4 + Math.sin(ang) * 14,
            ang,
            boss.enraged ? 215 : 185,
            1,
            i % 2 === 0 ? '#22d3ee' : '#7dd3fc',
            5.5,
            'enemy_ice_scythe',
            dir,
            boss.entityClass
          );
        }
        this.spawnShockwave(boss.x, boss.y - 4, 48, '#67e8f9', 0.24, 2.2);
      }
      if (boss.stateTimer <= 0) {
        boss.state = 'chase';
      }
      return;
    }

    if (boss.state === 'windup') {
      boss.stateTimer -= dt;
      if (boss.stateTimer <= 0) {
        this.executeBossPattern(boss, angleToPlayer);
      }
      return;
    }

    if (dist > 90) {
      this.moveWithCollision(
        boss,
        Math.cos(angleToPlayer) * boss.speed * speedMult * dt,
        Math.sin(angleToPlayer) * boss.speed * speedMult * dt
      );
    }

    boss.attackCooldown -= dt * phaseMult;
    if (boss.attackCooldown <= 0) {
      boss.aimAngle = angleToPlayer;
      boss.state = 'windup';
      boss.stateTimer = boss.enraged ? 0.42 : 0.56;
      boss.attackCooldown = boss.enraged ? 1.45 : 1.95;
    }
  }

  private executeBossPattern(boss: EnemyEntity, angleToPlayer: number) {
    boss.attackAnim = 1.0;
    boss.patternIndex = (boss.patternIndex + 1) % 3;
    const room = this.floor.rooms.find((r) => r.id === boss.roomId);

    if (boss.type === 'boss_warden') {
      if (boss.patternIndex === 0) {
        this.spawnShockwave(boss.x, boss.y + 8, 76, '#f59e0b', 0.36, 4.5);
        this.spawnImpactFlash(boss.x, boss.y + 8, '#fde047', 26);
        this.shakeMag = Math.max(this.shakeMag, 4.5);
        const n = boss.enraged ? 16 : 12;
        for (let i = 0; i < n; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, (i * Math.PI * 2) / n, 200, 1, '#f59e0b', 6, 'enemy_orb', 0, boss.entityClass);
        }
        boss.state = 'chase';
      } else if (boss.patternIndex === 1) {
        boss.aimAngle = angleToPlayer;
        boss.state = 'charge';
        boss.stateTimer = 0.58;
        this.spawnShockwave(boss.x, boss.y, 44, '#ef4444', 0.25, 3);
      } else {
        this.muzzleFlashes.push({
          x: boss.x + Math.cos(angleToPlayer) * 20,
          y: boss.y + Math.sin(angleToPlayer) * 20,
          angle: angleToPlayer,
          color: '#f97316',
          life: 0.1,
          maxLife: 0.1,
          size: 13,
        });
        for (let i = -2; i <= 2; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, angleToPlayer + i * 0.2, 265, 1, '#ef4444', 6, 'enemy_fire', 0, boss.entityClass);
        }
        if (boss.enraged && this.enemies.length < 4 && room) {
          const p = this.findSafeSpawnInRoom(room);
          this.createEnemy('goblin_grunt', p.x, p.y, room.id);
        }
        boss.state = 'chase';
      }
    } else if (boss.type === 'boss_archlich') {
      if (boss.patternIndex === 0) {
        // Signature Move: Radiating Spiraling Ice-Blade Vortex (multi-wave curving emission!)
        this.spawnShockwave(boss.x, boss.y - 4, 92, '#38bdf8', 0.38, 4.2);
        this.spawnBurst(boss.x, boss.y - 4, '#a5f3fc', 14, 140);
        boss.aimAngle = this.worldTime * 1.4;
        boss.state = 'attack';
        boss.stateTimer = boss.enraged ? 1.02 : 0.85;
        const arms = boss.enraged ? 8 : 6;
        for (let i = 0; i < arms; i++) {
          const ang = boss.aimAngle + (i * Math.PI * 2) / arms;
          this.spawnEnemyBullet(
            boss.x + Math.cos(ang) * 14,
            boss.y - 4 + Math.sin(ang) * 12,
            ang,
            boss.enraged ? 215 : 185,
            1,
            '#38bdf8',
            5.5,
            'enemy_ice_scythe',
            0.78,
            boss.entityClass
          );
        }
      } else if (boss.patternIndex === 1 && room) {
        this.spawnBurst(boss.x, boss.y, '#38bdf8', 18, 125);
        const pos = this.findSafeSpawnInRoom(room);
        boss.x = pos.x;
        boss.y = pos.y;
        this.spawnBurst(boss.x, boss.y, '#e0f2fe', 18, 125);
        this.spawnShockwave(boss.x, boss.y, 72, '#67e8f9', 0.34, 3.5);
        // Radiating arrival burst of 8 curving frost blades
        const burstCount = boss.enraged ? 10 : 8;
        for (let i = 0; i < burstCount; i++) {
          const ang = angleToPlayer + (i * Math.PI * 2) / burstCount;
          this.spawnEnemyBullet(boss.x, boss.y, ang, 190, 1, '#7dd3fc', 5, 'enemy_ice_scythe', -0.52, boss.entityClass);
        }
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'frost_nova',
          x: this.player.x,
          y: this.player.y,
          radius: 56,
          timer: 0.95,
          maxTimer: 0.95,
          damage: 2,
          tickTimer: 0,
          fromPlayer: false,
        });
        boss.state = 'chase';
      } else {
        // Radiating twin-curve crescent fan toward player
        this.spawnShockwave(boss.x, boss.y - 4, 62, '#38bdf8', 0.28, 3);
        const fan = boss.enraged ? 9 : 7;
        const half = Math.floor(fan / 2);
        for (let i = -half; i <= half; i++) {
          this.spawnEnemyBullet(
            boss.x,
            boss.y,
            angleToPlayer + i * 0.16,
            235,
            1,
            '#38bdf8',
            5.5,
            'enemy_ice_scythe',
            i * 0.14,
            boss.entityClass
          );
        }
        boss.state = 'chase';
      }
    } else {
      if (boss.patternIndex === 0) {
        const count = boss.enraged ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const ox = i === 0 ? 0 : (Math.random() - 0.5) * 140;
          const oy = i === 0 ? 0 : (Math.random() - 0.5) * 140;
          this.hazards.push({
            id: this.nextHazardId++,
            kind: 'meteor_telegraph',
            x: this.player.x + ox,
            y: this.player.y + oy,
            radius: 48,
            timer: 0.9,
            maxTimer: 0.9,
            damage: 2,
            tickTimer: 0,
            fromPlayer: false,
          });
        }
        boss.state = 'chase';
      } else if (boss.patternIndex === 1) {
        const rays = boss.enraged ? 18 : 14;
        for (let i = 0; i < rays; i++) {
          const ang = (i * Math.PI * 2) / rays + this.worldTime;
          this.spawnEnemyBullet(boss.x, boss.y, ang, 215, 1, '#f43f5e', 6, 'enemy_fire', 0, boss.entityClass);
          if (i % 2 === 0) {
            this.spawnEnemyBullet(boss.x, boss.y, ang + 0.1, 155, 1, '#fb923c', 5, 'enemy_orb', 0, boss.entityClass);
          }
        }
        boss.state = 'chase';
      } else {
        for (let i = -3; i <= 3; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, angleToPlayer + i * 0.16, 260, 1, '#f97316', 5, 'enemy_fire', 0, boss.entityClass);
        }
        boss.aimAngle = angleToPlayer;
        boss.state = 'charge';
        boss.stateTimer = 0.42;
      }
    }
  }

  private spawnEnemyBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
    radius: number,
    kind: Projectile['kind'] = 'enemy_orb',
    curveRate = 0,
    srcClass?: EntityClass,
    visualStyle?: Vol1ProjectileStyle,
    extra: {
      homing?: boolean;
      boomerang?: boolean;
      originX?: number;
      originY?: number;
      returnTimer?: number;
      spawnPool?: 'poison' | 'fire';
      maxLife?: number;
    } = {},
  ) {
    // V1-D 誓约阶梯：弹速 ×projSpeedMult；Boss/精英弹（L3+）与常规弹（L5）
    // 对玩家伤害 +1（oathDamageBonus）。srcClass 缺省 = 常规敌人。
    const oath = oathLevelDef(this.runOathLevel);
    const spd = speed * oath.projSpeedMult;
    const dmg = damage + oathDamageBonus(this.runOathLevel, srcClass);
    const life = extra.maxLife ?? 3.2;
    this.projectiles.push({
      id: this.nextProjId++,
      fromPlayer: false,
      kind,
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      radius,
      damage: dmg,
      crit: false,
      color,
      coreColor: '#ffffff',
      life,
      maxLife: life,
      pierceLeft: 0,
      blastRadius: 0,
      spin: 0,
      curveRate,
      curveDecay: curveRate !== 0 ? 0.65 : 0,
      trail: kind === 'enemy_ice_scythe' ? [{ x, y }] : undefined,
      srcClass,
      ...(visualStyle ? { visualStyle } : {}),
      ...(extra.homing ? { homing: true } : {}),
      ...(extra.boomerang ? { boomerang: true, originX: extra.originX ?? x, originY: extra.originY ?? y, returnTimer: extra.returnTimer ?? 0.45 } : {}),
      ...(extra.spawnPool ? { spawnPool: extra.spawnPool } : {}),
      hitIds: new Set<number>(),
    });
  }

  private updateProjectiles(dt: number) {
    const alive: Projectile[] = [];

    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) {
        if (!p.fromPlayer && p.spawnPool) {
          this.hazards.push({
            id: this.nextHazardId++,
            kind: p.spawnPool === 'fire' ? 'meteor_telegraph' : 'poison',
            x: p.x,
            y: p.y,
            radius: 32,
            timer: p.spawnPool === 'fire' ? 0.45 : 4.2,
            maxTimer: p.spawnPool === 'fire' ? 0.45 : 4.2,
            damage: 1,
            tickTimer: 0.25,
            fromPlayer: false,
          });
        }
        continue;
      }

      if (p.spin !== undefined) p.spin += dt * 12;

      if (!p.fromPlayer && p.boomerang && p.originX !== undefined && p.originY !== undefined) {
        p.returnTimer = (p.returnTimer ?? 0) - dt;
        if ((p.returnTimer ?? 0) <= 0) {
          const rAng = Math.atan2(p.originY - p.y, p.originX - p.x);
          const spd = Math.max(160, Math.hypot(p.vx, p.vy));
          p.vx += Math.cos(rAng) * spd * dt * 4.5;
          p.vy += Math.sin(rAng) * spd * dt * 4.5;
          const curSpd = Math.hypot(p.vx, p.vy);
          if (curSpd > spd) {
            p.vx = (p.vx / curSpd) * spd;
            p.vy = (p.vy / curSpd) * spd;
          }
        }
      }

      if (!p.fromPlayer && p.homing) {
        const desired = Math.atan2(this.player.y - p.y, this.player.x - p.x);
        const current = Math.atan2(p.vy, p.vx);
        const diff = this.angleDiff(desired, current);
        const speed = Math.hypot(p.vx, p.vy);
        const newAng = current + Math.max(-dt * 1.9, Math.min(dt * 1.9, diff));
        p.vx = Math.cos(newAng) * speed;
        p.vy = Math.sin(newAng) * speed;
      }

      // Spiraling curvature for emitted Cryo Archlich ice blades (radiates smoothly outward!)
      if (p.curveRate && Math.abs(p.curveRate) > 0.01) {
        const spd = Math.hypot(p.vx, p.vy);
        const newAng = Math.atan2(p.vy, p.vx) + p.curveRate * dt;
        p.vx = Math.cos(newAng) * spd;
        p.vy = Math.sin(newAng) * spd;
        if (p.curveDecay) {
          p.curveRate *= Math.max(0, 1 - p.curveDecay * dt);
        }
      }

      if (p.homing && p.fromPlayer && this.enemies.length > 0) {
        let nearest: EnemyEntity | null = null;
        let minD = 260;
        for (const e of this.enemies) {
          if (e.state === 'spawning') continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < minD) {
            minD = d;
            nearest = e;
          }
        }
        if (nearest) {
          const desired = Math.atan2(nearest.y - p.y, nearest.x - p.x);
          const current = Math.atan2(p.vy, p.vx);
          const diff = this.angleDiff(desired, current);
          const speed = Math.hypot(p.vx, p.vy);
          const newAng = current + Math.max(-dt * 6.5, Math.min(dt * 6.5, diff));
          p.vx = Math.cos(newAng) * speed;
          p.vy = Math.sin(newAng) * speed;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.trail) {
        const last = p.trail[p.trail.length - 1];
        if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 6) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 11) p.trail.shift();
        }
      }

      if ((p.kind === 'rocket' || p.kind === 'homing' || p.kind === 'enemy_ice_scythe') && Math.random() < 0.45) {
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          size: p.kind === 'rocket' ? 3 : 2,
          color: p.color,
          life: 0.22,
          maxLife: 0.22,
          fade: true,
        });
      }

      if (this.isSolidTileAt(p.x, p.y)) {
        // M3-A weapon mechanics: cinderflask burn pool / gravity well on impact
        const wallImpact = weaponMechanics.rocketImpactEffect(p.weaponId || '');
        if (wallImpact === 'burn_pool') weaponMechanics.spawnBurnPool(p.x, p.y);
        else if (wallImpact === 'gravity_well') weaponMechanics.spawnGravityWell(p.x, p.y);
        // perk_bullet_bounce: player bullets bounce off walls once at 70% damage
        if (
          p.fromPlayer &&
          this.build.stats.bulletBounce &&
          !p.bounced &&
          (p.kind === 'bullet' || p.kind === 'spread' || p.kind === 'cryo' || p.kind === 'poison')
        ) {
          // find the collision axis by testing each component separately
          const hitX = this.isSolidTileAt(p.x - p.vx * 0.02, p.y);
          const hitY = this.isSolidTileAt(p.x, p.y - p.vy * 0.02);
          if (hitX && !hitY) p.vx = -p.vx;
          else if (hitY && !hitX) p.vy = -p.vy;
          else {
            p.vx = -p.vx;
            p.vy = -p.vy;
          }
          p.x -= Math.sign(p.vx) * 3;
          p.y -= Math.sign(p.vy) * 3;
          p.bounced = true;
          p.damage = Math.max(1, Math.round(p.damage * 0.7));
          this.spawnBurst(p.x, p.y, p.color, 4, 70);
          alive.push(p);
          continue;
        }
        if (p.blastRadius > 0) {
          this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, p.fromPlayer);
        } else {
          this.spawnBurst(p.x, p.y, p.color, 4, 70);
        }
        continue;
      }

      let hitProp = false;
      for (const prop of [...this.floor.props]) {
        if (!prop.solid) continue;
        if (Math.abs(p.x - prop.x) < prop.w / 2 + p.radius * 0.5 && Math.abs(p.y - prop.y) < prop.h / 2 + p.radius * 0.5) {
          hitProp = true;
          if (prop.destructible) {
            this.damageProp(prop, p.damage, p.crit);
          }
          if (p.blastRadius > 0) {
            this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, p.fromPlayer);
          } else {
            this.spawnBurst(p.x, p.y, p.color, 4, 75);
          }
          break;
        }
      }
      if (hitProp) continue;

      if (p.fromPlayer) {
        let consumed = false;
        for (const e of [...this.enemies]) {
          if (e.state === 'spawning' || e.entityClass === 'npc' || p.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius) {
            p.hitIds.add(e.id);
            if (p.blastRadius > 0) {
              this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, true);
              consumed = true;
              break;
            } else {
              this.damageEnemy(e, p.damage, p.crit, p.vx * 0.14, p.vy * 0.14, false, 'direct');
              if (p.kind === 'cryo') {
                e.slowTimer = 2.6 * this.build.stats.statusDurationMult;
              } else if (p.kind === 'poison') {
                e.poisonTimer = 3.2 * this.build.stats.statusDurationMult;
                e.poisonTick = this.build.poisonTickInterval();
              }
              // relic_plague_vial: direct hits on poisoned targets stack +12% tick dmg
              if (e.poisonTimer > 0 && this.build.hasTriggerEffect('on_hit', 'poison_amplify')) {
                this.poisonAmpStacks.set(e.id, Math.min(5, (this.poisonAmpStacks.get(e.id) || 0) + 1));
              }
              // M3-A frost_nova_shard: 3rd hit on the same target freezes it
              if (p.weaponId) {
                const fr = weaponMechanics.frostHit(p.weaponId, e.id);
                if (fr.freeze) {
                  e.slowTimer = Math.max(e.slowTimer, 1.2);
                  this.spawnBurst(e.x, e.y, '#a5f3fc', 10, 95);
                  this.addFloatingText(e.x, e.y - 18, 'FROZEN', '#a5f3fc', 1.0);
                }
              }
              // M2 coatings (frost_coating / venom_coating / frost_salt)
              for (const fx of this.build.onDirectHit(p.crit)) {
                if (fx.kind === 'chill') {
                  e.slowTimer = Math.max(e.slowTimer, fx.duration);
                } else if (fx.kind === 'poison') {
                  e.poisonTimer = Math.max(e.poisonTimer, fx.duration);
                  e.poisonTick = this.build.poisonTickInterval();
                } else if (fx.kind === 'explosive_tip') {
                  this.runBuildEffects([fx], { x: p.x, y: p.y });
                }
              }
              // V1-A weapon affixes: poison_on_hit / chill_on_hit ride direct hits
              // (poison uses the standard engine tick damage, like M2 coatings).
              for (const fx of this.activeAffixEffects()) {
                if (fx.kind === 'poison_on_hit') {
                  e.poisonTimer = Math.max(e.poisonTimer, fx.duration * this.build.stats.statusDurationMult);
                  e.poisonTick = this.build.poisonTickInterval();
                } else if (fx.kind === 'chill_on_hit') {
                  e.slowTimer = Math.max(e.slowTimer, fx.duration * this.build.stats.statusDurationMult);
                }
              }
              if (p.pierceLeft > 0) {
                p.pierceLeft--;
              } else {
                consumed = true;
                break;
              }
            }
          }
        }
        if (consumed) continue;
      } else {
        // perk_melee_deflect: swings shatter enemy projectiles in arc
        // (affix_guard deflect_window_pct widens the arc ±%)
        const deflectPct = this.activeAffixEffects().reduce((a, fx) => (fx.kind === 'deflect_window_pct' ? a + fx.pct : a), 0);
        if (
          this.build.stats.meleeDeflect &&
          this.player.meleeSwingTimer > 0 &&
          Math.hypot(this.player.x - p.x, this.player.y - p.y) <= 72
        ) {
          const angDiff = Math.abs(this.angleDiff(Math.atan2(p.y - this.player.y, p.x - this.player.x), this.player.aimAngle));
          if (angDiff <= 1.25 * (1 + deflectPct)) {
            this.spawnBurst(p.x, p.y, '#e2e8f0', 5, 85);
            this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + 2);
            continue;
          }
        }
        if (Math.hypot(this.player.x - p.x, this.player.y - p.y) <= this.player.radius + p.radius - 2) {
          this.damagePlayer(p.damage + oathDamageBonus(this.runOathLevel, p.srcClass));
          this.spawnBurst(p.x, p.y, p.color, 5, 80);
          continue;
        }
      }

      alive.push(p);
    }

    this.projectiles = alive;
  }

  private updateHazards(dt: number) {
    const alive: HazardZone[] = [];
    for (const h of this.hazards) {
      h.timer -= dt;

      if (h.kind === 'poison') {
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.45;
          for (const e of [...this.enemies]) {
            if (e.entityClass === 'npc') continue;
            if (Math.hypot(e.x - h.x, e.y - h.y) <= h.radius + e.radius) {
              this.damageEnemy(e, h.damage, false, 0, 0, true);
            }
          }
          if (Math.hypot(this.player.x - h.x, this.player.y - h.y) <= h.radius) {
            this.damagePlayer(1 + oathDamageBonus(this.runOathLevel));
          }
        }
        if (h.timer > 0) alive.push(h);
      } else if (h.kind === 'ember') {
        // M5-B 余烬灼地：满周期循环（telegraph → burn → 复位）。
        if (h.timer <= 0) {
          h.timer = h.maxTimer; // restart cycle
          h.tickTimer = 0;
        }
        const phase = emberPhaseFromTimer(h.timer, this.envModifier ?? undefined);
        if (phase.damaging) {
          h.tickTimer -= dt;
          if (h.tickTimer <= 0) {
            h.tickTimer = (this.envModifier?.emberTickIntervalMs ?? 450) / 1000;
            if (Math.hypot(this.player.x - h.x, this.player.y - h.y) <= h.radius) {
              this.damagePlayer(h.damage + oathDamageBonus(this.runOathLevel, 'boss'));
            }
          }
        }
        alive.push(h);
      } else if (h.kind === 'meteor_telegraph' || h.kind === 'frost_nova') {
        if (h.timer <= 0) {
          const color = h.kind === 'frost_nova' ? '#38bdf8' : '#f97316';
          this.spawnBurst(h.x, h.y, color, 26, 175);
          this.spawnShockwave(h.x, h.y, h.radius * 1.15, color, 0.32, 4);
          this.spawnImpactFlash(h.x, h.y, '#fef08a', h.radius * 0.65);
          audio.explosion();
          this.shakeMag = Math.max(this.shakeMag, 5.5);
          if (Math.hypot(this.player.x - h.x, this.player.y - h.y) <= h.radius) {
            this.damagePlayer(h.damage + oathDamageBonus(this.runOathLevel, h.fromPlayer ? undefined : 'boss'));
          }
        } else {
          alive.push(h);
        }
      }
    }
    this.hazards = alive;
  }

  private triggerExplosion(x: number, y: number, radius: number, damage: number, fromPlayer: boolean) {
    audio.explosion();
    this.shakeMag = Math.max(this.shakeMag, 7.5);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
    // V1-A affix_blast blast_damage_pct: player explosions hit harder.
    if (fromPlayer) {
      const blastPct = this.activeAffixEffects().reduce((a, fx) => (fx.kind === 'blast_damage_pct' ? a + fx.pct : a), 0);
      if (blastPct > 0) damage = Math.round(damage * (1 + blastPct));
    }
    this.spawnBurst(x, y, '#f97316', 22, 185);
    this.spawnBurst(x, y, '#fef08a', 14, 125);
    this.spawnShockwave(x, y, radius * 1.05, '#fb923c', 0.34, 5);
    this.spawnShockwave(x, y, radius * 0.65, '#fef08a', 0.22, 3);
    this.spawnImpactFlash(x, y, '#fde047', radius * 0.55);

    for (const e of [...this.enemies]) {
      if (e.state === 'spawning') continue;
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        this.damageEnemy(e, fromPlayer ? damage : Math.max(12, damage * 10), false, 0, 0);
      }
    }
    for (const prop of [...this.floor.props]) {
      if (prop.destructible && Math.hypot(prop.x - x, prop.y - y) <= radius) {
        this.damageProp(prop, prop.isDummy ? damage : 30, false);
      }
    }
    if (!fromPlayer && Math.hypot(this.player.x - x, this.player.y - y) <= radius) {
      this.damagePlayer(2 + oathDamageBonus(this.runOathLevel));
    }
  }

  private damageProp(prop: WorldProp, dmg: number, crit: boolean = false) {
    // Live Sanctuary Training Dummy never dies—pops live damage & crit numbers!
    if (prop.isDummy) {
      prop.hitFlash = 0.14;
      audio.dummyHit();
      this.addFloatingText(
        prop.x + (Math.random() - 0.5) * 14,
        prop.y - 18,
        crit ? `${dmg}!` : `${dmg}`,
        crit ? '#facc15' : '#f8fafc',
        crit ? 1.2 : 1.0
      );
      this.spawnBurst(prop.x, prop.y, crit ? '#facc15' : '#ebd2aa', crit ? 8 : 5, 90);
      return;
    }

    prop.hp -= dmg;
    prop.hitFlash = 0.1;
    if (prop.hp > 0) return;

    this.floor.props = this.floor.props.filter((p) => p.id !== prop.id);
    if (prop.type === 'barrel_red') {
      this.triggerExplosion(prop.x, prop.y, 76, 36, true);
    } else if (prop.type === 'barrel_green') {
      audio.crateBreak();
      this.spawnBurst(prop.x, prop.y, '#4ade80', 16, 120);
      this.hazards.push({
        id: this.nextHazardId++,
        kind: 'poison',
        x: prop.x,
        y: prop.y,
        radius: 52,
        timer: 5.5,
        maxTimer: 5.5,
        damage: 5,
        tickTimer: 0.1,
        fromPlayer: true,
      });
    } else if (prop.type === 'pot') {
      audio.potBreak();
      this.spawnBurst(prop.x, prop.y, '#c27848', 11, 110);
      if (this.mode === 'PLAYING') {
        const roll = Math.random();
        if (roll < 0.45) this.spawnPickup('coin', prop.x, prop.y, 1);
        else if (roll < 0.72) this.spawnPickup('energy', prop.x, prop.y, 18);
      }
    } else {
      audio.crateBreak();
      this.spawnBurst(prop.x, prop.y, '#b8824f', 10, 100);
      if (this.mode === 'PLAYING') {
        const roll = Math.random();
        if (roll < 0.35) this.spawnPickup('coin', prop.x, prop.y, 2);
        else if (roll < 0.65) this.spawnPickup('energy', prop.x, prop.y, 22);
        else if (roll < 0.76) this.spawnPickup('heart', prop.x, prop.y, 1);
      }
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    damage: number,
    crit: boolean,
    kx: number,
    ky: number,
    silent: boolean = false,
    source: 'direct' | 'aoe' | 'pet' = 'direct',
  ) {
    // E2 story npc: absolute damage immunity (auto-aim/pet/projectiles skip npc)
    if (e.entityClass === 'npc') return;
    // V1-B consumable enchant oils (寒霜附魔油 → chill / 灰烬附魔油 → burn DoT).
    // Direct hits only (silent = DoT ticks / aoe / pet excluded) — chill rides
    // the standard slowTimer channel, burn rides the generic DoT tick channel.
    if (source === 'direct' && !silent) {
      if (this.frostOilTimer > 0) e.slowTimer = Math.max(e.slowTimer, 1.2);
      if (this.ashOilTimer > 0) {
        e.poisonTimer = Math.max(e.poisonTimer, 1.0);
        if (e.poisonTick <= 0 || e.poisonTick > 0.45) e.poisonTick = 0.45;
      }
    }
    // E2 elite 'affix_bulwark': flat incoming-damage reduction
    if (e.entityClass === 'elite') damage *= eliteDamageTakenMult(e.affixes ?? []);
    /* M2: conditional damage (frostbite_lamp / prism_round / hazard_ward …)
     * resolved here, before HP is touched (docs §2.2 on_hit). */
    let final = damage;
    if (source !== 'aoe' || damage > 0) {
      const cond = this.build.damageModifier(this.targetCtx(e));
      if (cond !== 1) final = Math.max(1, Math.round(final * cond));
      // conditional critDamage (assassins_lens low-HP bonus), scaled by the base crit mult
      if (crit) {
        const critBonus = this.build.critDamageBonus(this.targetCtx(e));
        if (critBonus > 0) final += Math.max(1, Math.round((final / this.build.stats.critDamage) * critBonus));
      }
    }
    e.hp -= final;
    e.hitFlash = 0.11;
    if (!e.isBoss && (kx !== 0 || ky !== 0)) {
      this.moveWithCollision(e, kx * 0.05, ky * 0.05);
    }
    if (!silent) {
      audio.hitEnemy(crit);
    }
    this.addFloatingText(
      e.x + (Math.random() - 0.5) * 14,
      e.y - e.radius - 6,
      crit ? `${final}!` : `${final}`,
      crit ? '#fde047' : '#ff4d24',
      crit ? 1.32 : 1.12
    );
    gameBus.emit('enemy:damaged', {
      type: e.type,
      damage: final,
      isCrit: crit,
      targetChilled: e.slowTimer > 0,
      targetPoisoned: e.poisonTimer > 0,
    });
    this.spawnImpactFlash(
      e.x + (Math.random() - 0.5) * 8,
      e.y + (Math.random() - 0.5) * 8,
      crit ? '#fde047' : '#fb923c',
      crit ? 22 : 14
    );
    this.spawnBurst(e.x, e.y, crit ? '#fde047' : '#fb923c', crit ? 10 : 6, 115);
    this.spawnBurst(e.x, e.y, '#ffffff', crit ? 4 : 2, 85);
    if (crit && source === 'direct') {
      // M2 on_crit triggers: splash / bounce / energy / frenzy (docs §2.2)
      this.runBuildEffects(this.build.onCritHit(), { x: e.x, y: e.y });
    }
    /* relic_winters_verdict: 4 consecutive hits on a chilled target → freeze + shatter */
    const fv = this.build.triggerParams('on_hit', 'frost_verdict');
    if (fv && source === 'direct' && !e.isBoss && e.slowTimer > 0 && e.hp > 0) {
      const hits = (this.frostVerdictHits.get(e.id) || 0) + 1;
      if (hits >= fv.hits) {
        this.frostVerdictHits.delete(e.id);
        e.slowTimer = Math.max(e.slowTimer, fv.freeze);
        const weapon = this.player.weapons[this.player.activeWeaponIdx];
        const shatter = Math.max(1, Math.round(weapon.damage * this.runStats().damageMult * fv.dmgPct));
        this.spawnShockwave(e.x, e.y, 64, '#38bdf8', 0.3, 4);
        this.addFloatingText(e.x, e.y - e.radius - 16, `${shatter}!`, '#7dd3fc', 1.2);
        e.hp -= shatter;
        if (e.hp <= 0) this.killEnemy(e, true);
      } else {
        this.frostVerdictHits.set(e.id, hits);
      }
    }
    if (crit) {
      this.spawnShockwave(e.x, e.y, 24, '#fde047', 0.18, 2.5);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
    }
    if (e.hp <= 0) {
      this.killEnemy(e, crit);
    }
  }

  private killEnemy(e: EnemyEntity, crit: boolean = false) {
    if (!this.enemies.some((en) => en.id === e.id)) return;
    this.enemies = this.enemies.filter((en) => en.id !== e.id);
    this.frostVerdictHits.delete(e.id);
    this.poisonAmpStacks.delete(e.id);
    this.affixCritEnergyCd.delete(e.id);
    this.bossFx.delete(e.id);
    this.bossPatterns.delete(e.id);
    this.bossCatalogByKey.delete(e.id);
    this.runKills++;
    // V1-Codex: vol-1 story-mob kills feed the 90-mob bestiary (meta v4,
    // lossless per-mob count; onMetaUpdate persists via App → saveMetaProgress).
    if (e.mobId && VOL1_MOB_BY_ID[e.mobId]) {
      // V1-Combat-Juice: pure tick — increments the count and fires a
      // discovery payload exactly once per mobId (0→1); second kills of the
      // same mob stay silent (二杀沉默).
      const tick = tickBestiaryKill(this.meta.bestiaryKills, e.mobId, VOL1_MOBS.length);
      const mobMeta: MetaProgress = { ...this.meta, bestiaryKills: tick.kills };
      this.meta = mobMeta;
      this.callbacks.onMetaUpdate(mobMeta);
      if (tick.discovered) {
        gameBus.emit('bestiary:discovered', tick.discovered);
      }
    }
    // V1-A coalball: kills feed cat xp (elite/boss worth more; anvil xpMult applies).
    this.grantCatXp(e.entityClass === 'elite' ? 8 : e.isBoss ? 30 : 2);
    // 霜毒猫 status_burst: kills spread poison + frost in a radius.
    const statusBurst = this.catEffects().find((fx): fx is Extract<CatFormEffect, { kind: 'status_burst' }> => fx.kind === 'status_burst');
    if (statusBurst && !e.isBoss) {
      const statusDur = this.build.stats.statusDurationMult;
      for (const other of this.enemies) {
        if (other.state === 'spawning' || other.entityClass === 'npc') continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) <= statusBurst.radius + other.radius) {
          other.slowTimer = Math.max(other.slowTimer, 1.2 * statusDur);
          other.poisonTimer = Math.max(other.poisonTimer, 2.2 * statusDur);
          other.poisonTick = this.build.poisonTickInterval();
        }
      }
      this.spawnBurst(e.x, e.y, '#4ade80', 12, 100);
    }
    audio.enemyDie();

    // E2 elites: meta counter + guaranteed sustain drops (docs v2.2)
    if (e.entityClass === 'elite') {
      this.spawnPickup('heart', e.x - 10, e.y, 1);
      this.spawnPickup('energy', e.x + 10, e.y, 45);
      const eliteMeta: MetaProgress = { ...this.meta, eliteKills: (this.meta.eliteKills || 0) + 1 };
      this.meta = eliteMeta;
      this.callbacks.onMetaUpdate(eliteMeta);
    }

    this.spawnBurst(e.x, e.y, e.isBoss ? '#fbbf24' : '#f97316', e.isBoss ? 44 : 18, e.isBoss ? 220 : 135);
    this.spawnImpactFlash(e.x, e.y, e.isBoss ? '#fef08a' : '#fb923c', e.isBoss ? 52 : 22);
    this.spawnShockwave(e.x, e.y, e.isBoss ? 96 : 32, e.isBoss ? '#fbbf24' : '#fb923c', e.isBoss ? 0.45 : 0.22, e.isBoss ? 5 : 2.5);

    // M2 on_kill triggers: freeze_nearby / ice_shatter / poison_spread / poison_cloud / energy / heals
    if (!e.isBoss) {
      this.runBuildEffects(this.build.onKill(this.targetCtx(e), crit), { x: e.x, y: e.y });
    }

    const stats = this.runStats();
    // V1-D 誓约奖励阶梯：掉落魂晶 ×gemRewardMult。
    const oathGemMult = oathLevelDef(this.runOathLevel).gemRewardMult;

    if (e.isBoss) {
      this.runBossesSlain++;
      // V1-Boss-And-Build-Polish: 卷一 Boss 击杀高潮——短促顿帧（~160ms）+
      // 金色闪屏/震屏（复用 cutsceneFx 共享通道，服从防晕影设置）+ 清晰击败横幅。
      // 卷二/三 Boss（含隐藏 Boss）维持原有反馈（红线：不碰卷二/卷三）。
      const vol1Climax = e.catalogKey ? bossEntry(e.catalogKey)?.volume === 'catacombs' : false;
      if (vol1Climax) {
        this.cutsceneFx({ shake: 13, flash: true, hitstopMs: 160 });
      }
      this.hitstopTimer = Math.max(this.hitstopTimer, vol1Climax ? 0.16 : 0.075);
      if (!vol1Climax) this.shakeMag = Math.max(this.shakeMag, 11);
      audio.explosion();
      for (let i = 0; i < 12; i++) {
        this.spawnPickup('coin', e.x, e.y, Math.round(3 * stats.dropMult));
      }
      for (let i = 0; i < 10; i++) {
        this.spawnPickup('gem', e.x, e.y, Math.max(1, Math.round(6 * stats.dropMult * oathGemMult)));
      }
      this.spawnPickup('heart', e.x - 16, e.y, 2);
      this.spawnPickup('energy', e.x + 16, e.y, 60);

      // V1-D Boss Rush：连战中不重复写永久解锁（vol-1 已通关才有 rush 入口）。
      const inRush = this.bossRush !== null;
      // V2-A: only the dead ACT boss settles the boss node — the optional
      // hidden boss carries its own victory path (settleHiddenBossKill).
      const deadBossKey = e.catalogKey ?? e.type;
      const bossWeaponUnlockMap: Record<string, string> = {
        boss_warden: 'frost_lance',
        boss_archlich: 'arc_railgun',
        boss_overlord: 'sunbreaker_staff',
      };
      const bossBiomeUnlockMap: Record<string, { id: BiomeId; label: string }> = {
        boss_warden: { id: 'frost', label: 'Frost Crypt (2-1)' },
        boss_archlich: { id: 'citadel', label: 'Obsidian Citadel (3-1)' },
      };

      const unlockedId = inRush ? undefined : bossWeaponUnlockMap[e.type];
      const unlockedBiome = inRush ? undefined : bossBiomeUnlockMap[e.type];

      const bossesSet = new Set(this.meta.bossesDefeated);
      if (!inRush) bossesSet.add(e.name);
      gameBus.emit('boss:defeated', { bossKey: e.type });
      // E2 campaign: act boss node defeated (BuildManager arms the boss perk node;
      // App plays bossOutro / act outro on this). V2-A: hidden-boss deaths do
      // NOT fire this — the act boss is still standing.
      // E2 campaign: act boss node defeated (BuildManager arms the boss perk node;
      // App plays bossOutro / act outro on this). V2-A: hidden-boss deaths do
      // NOT fire this — the act boss is still standing.
      if (this.campaignAct !== null && this.campaignBossKey !== null && deadBossKey === this.campaignBossKey) {
        gameBus.emit('campaign:boss_defeated', { act: this.campaignAct, bossKey: this.campaignBossKey });
        // V1-B: vol-1 boss guaranteed drops → bag (equipment/consumables/证物).
        this.grantBossLoot(this.campaignAct);
      }
      // V2-A: optional hidden boss defeated → registry + extra rewards + continue.
      if (this.hiddenBossFight && deadBossKey === this.hiddenBossFight.bossKey) {
        this.settleHiddenBossKill(e);
      }
      const weaponSet = new Set(this.meta.unlockedWeapons);
      const biomeSet = new Set<BiomeId>(this.meta.unlockedBiomes);

      if (unlockedId && !weaponSet.has(unlockedId)) {
        weaponSet.add(unlockedId);
        const wDef = WEAPON_MAP[unlockedId];
        if (wDef) {
          this.runNewlyUnlocked.push(tWeapon(wDef).name);
        }
      }
      if (unlockedBiome && !biomeSet.has(unlockedBiome.id)) {
        biomeSet.add(unlockedBiome.id);
        this.runNewlyUnlockedBiomes.push(tBiome(unlockedBiome.id).shortcutLabel);
      }

      if (this.runNewlyUnlocked.length > 0 || this.runNewlyUnlockedBiomes.length > 0) {
        const latestW = this.runNewlyUnlocked[this.runNewlyUnlocked.length - 1];
        const latestB = this.runNewlyUnlockedBiomes[this.runNewlyUnlockedBiomes.length - 1];
        this.showBanner(
          t('banner.bossConquered'),
          [
            latestW ? tf('banner.unlockedItem', { item: latestW }) : null,
            latestB ? tf('banner.shortcutItem', { biome: latestB }) : null,
          ]
            .filter(Boolean)
            .join(' · '),
          3.4
        );
      } else if (vol1Climax) {
        // V1-Boss-And-Build-Polish: 无解锁横幅时（如 Act 01–08、10）展示清晰的
        // 击败横幅（放在 loot/unlock 横幅之后，避免被「WEAPON ACQUIRED」覆盖）；
        // 有解锁时沿用既有 banner.bossConquered（含击败语义 + 解锁信息）。
        const zhKill = getLanguage() === 'zh';
        this.showBanner(
          t('hud.bossDefeated', getLanguage()),
          bossDisplayText(e.catalogKey, zhKill ? 'zh' : 'en', e.name),
          2.6,
        );
        this.emitHud(); // 立即入快照（cutscene 暂停期 update 停发，不补发则横幅滞留旧值）
      }

      const updatedMeta: MetaProgress = {
        ...this.meta,
        bossesDefeated: Array.from(bossesSet),
        unlockedWeapons: Array.from(weaponSet),
        unlockedBiomes: Array.from(biomeSet),
        // E2 campaign: act boss registry (meta v4) — V2-A: act boss only,
        // the optional hidden boss writes itself in settleHiddenBossKill.
        ...(this.campaignAct !== null && this.campaignBossKey !== null && deadBossKey === this.campaignBossKey && !this.meta.actBossesDefeated.includes(this.campaignBossKey)
          ? { actBossesDefeated: [...this.meta.actBossesDefeated, this.campaignBossKey] }
          : {}),
      };
      this.meta = updatedMeta;
      this.callbacks.onMetaUpdate(updatedMeta);
      // V1-D Boss Rush：连战推进（下一个 Boss / 中场补给 / 终盘结算）。
      if (this.bossRush) this.advanceBossRush();
    } else {
      const coinVal = Math.max(1, Math.round((1 + Math.floor(Math.random() * 3)) * stats.dropMult));
      this.spawnPickup('coin', e.x, e.y, coinVal);
      if (Math.random() < 0.72) {
        this.spawnPickup('energy', e.x, e.y, Math.round(16 * stats.energyPickupBonus));
      }
      if (Math.random() < 0.28) {
        this.spawnPickup('gem', e.x, e.y, Math.max(1, Math.round(3 * stats.dropMult * oathGemMult)));
      }
      // V1-B: vol-1 elite pool roll (one entry per elite kill; weighted with
      // a no-drop slot; `requiresFlag` entries skipped while unmet).
      if (e.entityClass === 'elite' && this.campaignAct !== null) {
        const drop = rollEliteDrop(this.campaignAct, this.meta);
        if (drop) this.grantLoot(drop);
        // V1-Playtest-Fix: 精英装备/武器掉率提至 55%（装备↔武器各半，
        // 全拥有时退而掉背包武器）——第一卷爽快爆装。
        if (Math.random() < 0.55) {
          if (Math.random() < 0.5) {
            if (!this.grantUnownedEquipmentDrop()) this.grantBagWeaponDrop();
          } else {
            this.grantBagWeaponDrop();
          }
        }
      }
    }
  }

  private damagePlayer(amount: number) {
    if (this.player.iFrames > 0 || this.mode !== 'PLAYING') return;

    /* M2: damage reduction — shield-up conditional (iron_plating) included while shielded */
    const dr = this.player.shield > 0 ? this.build.stats.damageReductionShieldUp : this.build.stats.damageReduction;
    amount = Math.max(1, Math.round(amount * (1 - dr)));

    this.player.iFrames = 0.65;
    this.player.hitFlash = 0.22;
    this.player.shieldRegenTimer = 0;
    this.player.shieldRegenAcc = 0;
    this.shakeMag = Math.max(this.shakeMag, 6);

    const hadShield = this.player.shield > 0;
    let shieldAbsorbed = 0;
    let brokeShield = false;

    if (this.player.shield > 0) {
      shieldAbsorbed = Math.min(this.player.shield, amount);
      this.player.shield -= shieldAbsorbed;
      let rem = amount - shieldAbsorbed;
      brokeShield = hadShield && this.player.shield <= 0;

      // 铁壁猫 shield_bubble: armed bubble absorbs one hit outright.
      if (this.catBubbleArmed && rem >= 0) {
        this.catBubbleArmed = false;
        this.catBubbleCd = 10;
        rem = 0;
        this.player.iFrames = 0.5;
        this.spawnShockwave(this.player.x, this.player.y, 56, '#38bdf8', 0.32, 4);
        this.addFloatingText(this.player.x, this.player.y - 40, 'CAT BUBBLE', '#38bdf8', 1.1);
      }
      // 铁壁猫 shield_overflow_guard: absorbs the overflow once per shield cycle.
      if (rem > 0 && this.catOverflowGuardArmed) {
        this.catOverflowGuardArmed = false;
        rem = 0;
        this.addFloatingText(this.player.x, this.player.y - 34, 'AEGIS CAT', '#38bdf8', 1.1);
      }

      // perk_shield_gate: overflow interception, once per shield cycle
      if (rem > 0 && this.build.tryAegisGate(true)) {
        rem = 0;
        this.player.iFrames = 0.6;
        this.addFloatingText(this.player.x, this.player.y - 34, 'AEGIS GATE', '#38bdf8', 1.1);
      }
      if (rem > 0) {
        this.player.hp = Math.max(0, this.player.hp - rem);
      }
      audio.playerHit(rem === 0);
      this.addFloatingText(this.player.x, this.player.y - 20, `-${amount}`, rem > 0 ? '#ef4444' : '#cbd5e1', 1.1);

      if (brokeShield) {
        // M2 on_shield_break: shield_burst / retribution_aegis shockwaves
        this.runBuildEffects(this.build.onShieldBreak(), { x: this.player.x, y: this.player.y });
      }
    } else {
      this.player.hp = Math.max(0, this.player.hp - amount);
      audio.playerHit(false);
      this.addFloatingText(this.player.x, this.player.y - 20, `-${amount}`, '#ef4444', 1.2);
    }

    gameBus.emit('player:damaged', { amount, shieldAbsorbed, brokeShield });

    /* M2 thorns (thorn_mail / thorned_plate / carapace): reflect capped at maxShield×30 */
    const thorns = this.build.computeThorns(amount, this.player.maxShield);
    if (thorns >= 1) {
      const attacker = this.enemies
        .filter((en) => en.state !== 'spawning')
        .sort((a, b) => Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y))
        .find((en) => Math.hypot(en.x - this.player.x, en.y - this.player.y) <= 130);
      if (attacker) {
        this.damageEnemy(attacker, Math.round(thorns), false, 0, 0, true, 'aoe');
        this.spawnBurst(attacker.x, attacker.y, '#f43f5e', 6, 90);
      }
    }

    this.spawnBurst(this.player.x, this.player.y, '#ef4444', 10, 110);
    this.emitHud();

    if (this.player.hp <= 0) {
      /* M2 fatal-save order: emergency_barrier → phoenix_ember → death (docs §2.2) */
      const save = this.build.onFatal(this.player.maxHp);
      if (save) {
        this.player.hp = save.healTo;
        this.player.iFrames = save.invuln;
        this.addFloatingText(this.player.x, this.player.y - 40, save.source === 'perk_emergency_barrier' ? 'EMERGENCY BARRIER!' : 'PHOENIX EMBER!', '#fde047', 1.3);
        this.spawnShockwave(this.player.x, this.player.y, 90, '#fde047', 0.4, 5);
        this.emitHud();
        return;
      }
      gameBus.emit('player:died', null);
      if (this.bossRush) {
        // V1-D Boss Rush：死亡即结算失败（无同段重试）。
        this.bossRush = null;
        this.finishRun(false);
      } else if (this.campaignAct !== null) {
        // E2 campaign: same-act death → segment-level retry (docs v2.2)
        this.retryCampaignSegment();
      } else {
        this.finishRun(false);
      }
    }
  }

  /**
   * DEV utility (import.meta.env.DEV callers only): teleport the player to
   * the center of a room of the given type on the current floor. Used by the
   * M2 screenshot/debug workflow; inert in production builds.
   */
  /** DEV utility: spawn a fragment beacon pickup at the player position. */
  public devSpawnFragmentAtPlayer(fid: string): void {
    this.floor.pickups.push({
      id: this.nextPickupId++,
      type: 'fragment',
      x: this.player.x,
      y: this.player.y,
      vx: 0,
      vy: 0,
      value: 0,
      fragmentId: fid as 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6',
      bobOffset: Math.random() * Math.PI * 2,
      life: Number.POSITIVE_INFINITY,
    });
  }

  public devTeleportToRoom(type: RoomType): boolean {
    const room = this.floor.rooms.find((r) => r.type === type);
    if (!room) return false;
    this.player.x = (room.tx + room.tw / 2) * TILE_SIZE;
    this.player.y = (room.ty + room.th / 2) * TILE_SIZE;
    return true;
  }

  /** DEV staging: jump straight to a campaign act segment (QA screenshots). */
  public devJumpSegment(segment: 1 | 2 | 3): boolean {
    if (this.campaignAct === null) return false;
    this.loadCampaignSegment(segment);
    return true;
  }

  /** E2 dev: spawn an elite near the player (screenshot / QA hook, DEV only).
   * Offset defaults keep it out of the player sprite so the gold kit reads. */
  public devSpawnEliteAtPlayer(type: EnemyType = 'bone_knight', dx: number = -150, dy: number = -24): boolean {
    const room = this.getRoomContaining(this.player.x, this.player.y);
    if (!room) return false;
    if (this.campaignAct !== null && this.campaignAct >= 1 && this.campaignAct <= 10) {
      this.spawnVol1Mob(pickVol1MobForAct(this.campaignAct), this.player.x + dx, this.player.y + dy, room.id, true);
    } else {
      this.spawnElite(type, this.player.x + dx, this.player.y + dy, room.id);
    }
    this.emitHud();
    return true;
  }

  /** E2 dev: spawn a story npc near the player (screenshot / QA hook, DEV only). */
  public devSpawnNpcAtPlayer(npcId: string = 'npc_act01_vigil'): boolean {
    return this.spawnNpc(npcId, this.player.x + 76, this.player.y + 10);
  }

  /** E2 dev: live enemy census (screenshot / QA hook, DEV only). */
  public devEnemyInfo(): Array<{ id: number; type: string; cls: string; name: string; x: number; y: number; hp: number; state: string }> {
    return this.enemies.map((e) => ({
      id: e.id,
      type: e.type,
      cls: e.entityClass ?? 'enemy',
      name: e.name,
      x: Math.round(e.x),
      y: Math.round(e.y),
      hp: Math.round(e.hp),
      state: e.state,
    }));
  }

  /** Floor id in 'act-level' form (docs §2.2): index 0 → '1-1', 8 → '3-3'. */
  private floorIdOf(index: number): string {
    return `${Math.floor(index / 3) + 1}-${(index % 3) + 1}`;
  }

  /** DEV staging: add run coins (screenshot hooks). */
  public addRunCoins(n: number): void {
    this.runCoins += Math.max(0, Math.round(n));
    this.emitHud();
  }

  /** DEV staging: in-run coalball snapshot (screenshot hooks). */
  public devCatInfo(): Record<string, unknown> {
    return {
      level: this.catRun.level,
      xp: Math.round(this.catRun.xp),
      tier: this.catRun.profile.tier,
      form: this.catRun.form,
      damageMult: Number(this.catRun.profile.damageMult.toFixed(2)),
      effects: this.catRun.profile.effects.map((e) => e.kind),
    };
  }

  /* ---------------- M2: event-room effects & secret walls ---------------- */

  private runDamageBuffMult = 1; // event 'buff-damage' (+8% each, max 3 stacks)

  /** Apply an event-room choice effect (events.ts 'effect' enum). */
  public applyEventEffect(effect: string): void {
    switch (effect) {
      case 'heal-small':
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
        break;
      case 'energy-small':
        this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + 40);
        break;
      case 'gold-small':
        this.runCoins += 15;
        break;
      case 'buff-damage':
        this.runDamageBuffMult = Math.min(1.24, this.runDamageBuffMult + 0.08); // max 3 stacks
        break;
      case 'buff-shield':
        this.player.maxShield += 1;
        this.player.shield += 1;
        break;
      case 'ambush': {
        const pool = this.floor.biome.id === 'catacombs'
          ? ['goblin_grunt', 'goblin_sniper']
          : this.floor.biome.id === 'frost'
            ? ['frost_mage', 'bone_knight']
            : ['flame_imp', 'citadel_heavy'];
        const count = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 180 + Math.random() * 60;
          this.createEnemy(
            pool[i % pool.length] as EnemyType,
            this.player.x + Math.cos(ang) * dist,
            this.player.y + Math.sin(ang) * dist,
            this.getRoomContaining(this.player.x, this.player.y)?.id ?? 0,
          );
        }
        this.showBanner('AMBUSH!', this.lang2('中伏！'), 1.6);
        break;
      }
      case 'clue':
      case 'none':
      default:
        break; // clue is written by the App layer into meta.storyFlags.clues
    }
    this.emitHud();
  }

  private lang2(zh: string): string {
    return zh; // banner copy is bilingual upstream; keep zh for the CN-primary build
  }

  /** Secret-wall unlock check (2-2 / 3-2 hidden rooms) — called near player. */
  private checkSecretWalls(): void {
    const walls = this.floor.props.filter((p) => p.type === 'secret_wall');
    if (walls.length === 0) return;
    const floorId = this.floorIdOf(this.floorIndex);
    const frags = this.meta.storyFlags.fragments.length;
    let unlocked = false;
    if (floorId === '2-2') {
      const combatRooms = this.floor.rooms.filter((r) => r.type === 'combat');
      const allCleared = combatRooms.length > 0 && combatRooms.every((r) => r.cleared);
      unlocked = allCleared || frags >= 2;
    } else if (floorId === '3-2') {
      unlocked = frags >= 4 || this.meta.storyFlags.crimsonPact;
    }
    if (!unlocked) {
      // proximity hint (once per second-ish; cheap check inside radius only)
      const w0 = walls[0];
      if (Math.hypot(this.player.x - w0.x, this.player.y - w0.y) < 120) {
        // no-op hint spam guard: banner is short and rare
      }
      return;
    }
    this.floor.props = this.floor.props.filter((p) => p.type !== 'secret_wall');
    this.showBanner('SECRET ROOM', this.lang2('隐藏房间已开启'), 2);
  }

  /* ------------------------------------------------------------------ */
  /* M2 Build system integration (docs/M2_BUILD_ARCHITECTURE_DRAFT §4)   */
  /* ------------------------------------------------------------------ */

  /** Base+upgrade+build stats snapshot (use INSTEAD of computePlayerStats). */
  private runStats() {
    return computeRunStats(this.meta, this.build.stats, this.build.dynamicDamageBonus());
  }

  /** Re-apply derived maxima when relics/perks change mid-run. */
  private applyBuildStats(): void {
    if (this.mode !== 'PLAYING') return;
    const stats = this.runStats();
    this.player.maxHp = stats.maxHp;
    this.player.maxShield = stats.maxShield;
    this.player.maxEnergy = stats.maxEnergy;
    this.player.dashMaxCooldown = stats.dashCooldown;
    this.player.hp = Math.min(this.player.hp, this.player.maxHp);
    this.player.shield = Math.min(this.player.shield, this.player.maxShield);
    this.player.energy = Math.min(this.player.energy, this.player.maxEnergy);
    this.emitHud();
  }

  /** Boss perk pick: +1 shield (docs v1.2 — boss offers refill 1 shield). */
  public grantPerkShieldRefill(): void {
    if (this.mode !== 'PLAYING') return;
    this.player.shield = Math.min(this.player.maxShield, this.player.shield + 1);
    this.addFloatingText(this.player.x, this.player.y - 28, '+1 SHIELD', '#38bdf8', 1);
    this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 8, 70);
    this.emitHud();
  }

  /** Target state snapshot for conditional modifiers. */
  private targetCtx(e: EnemyEntity): DamageTargetCtx {
    return {
      chilled: e.slowTimer > 0,
      poisoned: e.poisonTimer > 0,
      fullHp: e.hp >= e.maxHp - 0.001,
      lowHp: e.hp < e.maxHp * 0.35,
    };
  }

  /** Execute BuildEffect list returned by BuildManager decision APIs. */
  private runBuildEffects(effects: BuildEffect[], at: { x: number; y: number }, powerPct = 1): void {
    const weapon = this.player.weapons[this.player.activeWeaponIdx];
    const stats = this.runStats();
    for (const fx of effects) {
      switch (fx.kind) {
        case 'crit_splash':
        case 'ice_shatter': {
          const dmg = Math.max(1, Math.round(weapon.damage * stats.damageMult * fx.dmgPct * powerPct));
          if (fx.kind === 'ice_shatter' && fx.chill > 0) {
            for (const e of [...this.enemies]) {
              if (Math.hypot(e.x - at.x, e.y - at.y) <= fx.radius + e.radius) e.slowTimer = Math.max(e.slowTimer, fx.chill);
            }
          }
          this.triggerExplosion(at.x, at.y, fx.radius, dmg, true);
          break;
        }
        case 'crit_bounce': {
          const dmg = Math.max(1, Math.round(weapon.damage * stats.damageMult * fx.dmgPct));
          const targets = this.enemies
            .filter((e) => e.state !== 'spawning')
            .sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))
            .slice(0, fx.targets);
          for (const tg of targets) {
            const ang = Math.atan2(tg.y - at.y, tg.x - at.x);
            this.projectiles.push({
              id: this.nextProjId++,
              fromPlayer: true,
              kind: 'homing',
              x: at.x,
              y: at.y,
              vx: Math.cos(ang) * 300,
              vy: Math.sin(ang) * 300,
              radius: 4,
              damage: dmg,
              crit: false,
              color: '#fde047',
              coreColor: '#fef08a',
              life: 1.0,
              maxLife: 1.0,
              pierceLeft: 0,
              blastRadius: 0,
              homing: true,
              hitIds: new Set<number>(),
            });
          }
          break;
        }
        case 'crit_energy':
          this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + fx.energy * powerPct);
          break;
        case 'crit_frenzy':
          this.player.critFrenzyTimer = Math.max(this.player.critFrenzyTimer, fx.duration);
          break;
        case 'chill':
        case 'freeze_nearby': {
          const radius = fx.kind === 'chill' ? 0 : fx.radius;
          for (const e of [...this.enemies]) {
            if (e.state === 'spawning') continue;
            if (radius === 0 || Math.hypot(e.x - at.x, e.y - at.y) <= radius + e.radius) {
              e.slowTimer = Math.max(e.slowTimer, fx.duration);
            }
          }
          break;
        }
        case 'poison':
          // Applied to the hit target directly by the caller (needs the enemy ref).
          break;
        case 'explosive_tip':
          if (Math.random() < fx.chance) {
            const dmg = Math.max(1, Math.round(weapon.damage * stats.damageMult * fx.dmgPct));
            this.triggerExplosion(at.x, at.y, fx.radius, dmg, true);
          }
          break;
        case 'poison_spread':
          for (const e of [...this.enemies]) {
            if (e.state === 'spawning' || e.poisonTimer > 0) continue;
            if (Math.hypot(e.x - at.x, e.y - at.y) <= fx.radius + e.radius) {
              e.poisonTimer = Math.max(e.poisonTimer, 3.2 * this.build.stats.statusDurationMult);
              e.poisonTick = this.build.poisonTickInterval();
            }
          }
          break;
        case 'poison_cloud':
          this.hazards.push({
            id: this.nextHazardId++,
            kind: 'poison',
            x: at.x,
            y: at.y,
            radius: fx.radius,
            timer: fx.duration,
            maxTimer: fx.duration,
            damage: Math.max(1, Math.round(weapon.damage * stats.damageMult * fx.dmgPct)),
            tickTimer: 0.1,
            fromPlayer: true,
          });
          break;
        case 'kill_energy':
          this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + fx.energy);
          break;
        case 'kill_heal':
          if (this.player.hp < this.player.maxHp) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + fx.heal);
            this.addFloatingText(this.player.x, this.player.y - 24, `+${fx.heal} HP`, '#4ade80', 1);
          }
          break;
        case 'shockwave': {
          const dmg = Math.max(1, Math.round(weapon.damage * stats.damageMult * fx.dmgPct));
          this.spawnShockwave(at.x, at.y, fx.radius, '#7dd3fc', 0.32, 4.5);
          for (const e of [...this.enemies]) {
            if (e.state === 'spawning') continue;
            if (Math.hypot(e.x - at.x, e.y - at.y) <= fx.radius + e.radius) {
              if (fx.stun > 0) e.slowTimer = Math.max(e.slowTimer, fx.stun);
              this.damageEnemy(e, dmg, false, 0, 0, false, 'aoe');
            }
          }
          break;
        }
        case 'soul_fire': {
          const dmg = Math.max(1, Math.round(weapon.damage * stats.damageMult * fx.dmgPct * powerPct));
          for (let i = 0; i < fx.count; i++) {
            const ang = Math.random() * Math.PI * 2;
            this.projectiles.push({
              id: this.nextProjId++,
              fromPlayer: true,
              kind: 'homing',
              x: at.x + Math.cos(ang) * 14,
              y: at.y + Math.sin(ang) * 14,
              vx: Math.cos(ang) * 220,
              vy: Math.sin(ang) * 220,
              radius: 5,
              damage: dmg,
              crit: false,
              color: '#a5f3fc',
              coreColor: '#ecfeff',
              life: fx.duration,
              maxLife: fx.duration,
              pierceLeft: 0,
              blastRadius: 0,
              homing: true,
              hitIds: new Set<number>(),
            });
          }
          break;
        }
        case 'echo_cast':
          this.buildTimers.push({
            t: fx.delay,
            fn: () => {
              this.runBuildEffects(
                this.build.onSkillCast().filter((f) => f.kind !== 'echo_cast'),
                { x: this.player.x, y: this.player.y },
                fx.powerPct,
              );
            },
          });
          break;
        case 'phantoms':
          this.build.setPhantomCount(Math.min(fx.max, this.build.dynamicDamageBonus() / 0.12 + fx.count));
          this.player.phantomTimer = 12;
          this.spawnBurst(this.player.x, this.player.y, '#c4b5fd', 16, 120);
          break;
        case 'reveal_rooms':
          for (const room of this.floor.rooms) {
            if (room.type === 'portal' || room.type === 'treasure' || room.type === 'boss') room.discovered = true;
          }
          break;
      }
    }
  }

  private finishRun(victory: boolean) {
    this.pushPause('run-ended');
    audio.setMusicTrack('sanctuary');
    gameBus.emit('run:ended', {
      victory,
      floorId: this.floorIdOf(this.floorIndex),
      durationSeconds: Math.round(this.runTime),
    });
    const bonusGems = victory
      ? (this.rushClearBonusGems ?? 120)
      : 15 + this.floorIndex * 12 + this.runBossesSlain * 25;
    const totalAddedGems = this.runGems + bonusGems;

    const updatedMeta: MetaProgress = {
      ...this.meta,
      soulGems: this.meta.soulGems + totalAddedGems,
      totalKills: this.meta.totalKills + this.runKills,
      totalPlaySeconds: (this.meta.totalPlaySeconds || 0) + Math.round(this.runTime),
    };
    this.meta = updatedMeta;
    this.callbacks.onMetaUpdate(updatedMeta);

    // V1-B: daily challenge local-board submit (fire-and-forget; store keeps
    // the last 30 days). Only daily runs carry factor ids.
    if (this.dailyFactors) {
      void this.dailyBoard.submit({
        dateKey: this.dailyFactors.dateKey,
        score: dailyScore({
          gemsEarned: totalAddedGems,
          kills: this.runKills,
          bossKills: this.runBossesSlain,
          scoreMult: this.dailyFactors.scoreMult,
        }),
        kills: this.runKills,
        floorsCleared: this.floorIndex + 1,
        bossKills: this.runBossesSlain,
        soulGems: totalAddedGems,
        heroId: this.meta.selectedHero,
        factorIds: this.dailyFactors.factors.map((f) => f.id),
        achievedAt: new Date().toISOString(),
      });
    }

    this.callbacks.onRunEnd({
      victory,
      floorLabel: this.floor.stageLabel,
      kills: this.runKills,
      bossesSlain: this.runBossesSlain,
      coinsEarned: this.runCoins,
      gemsEarned: this.runGems,
      bonusGems,
      timeSeconds: Math.round(this.runTime),
      weaponsUsed: Array.from(this.runWeaponsUsed),
      newlyUnlockedWeapons: [...this.runNewlyUnlocked],
      newlyUnlockedBiomes: [...this.runNewlyUnlockedBiomes],
    });
  }

  private spawnPickup(type: 'coin' | 'gem' | 'energy' | 'heart', x: number, y: number, value: number) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 55;
    this.floor.pickups.push({
      id: this.nextPickupId++,
      type,
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      value,
      bobOffset: Math.random() * 6,
      life: 60,
    });
  }

  private updatePickups(dt: number) {
    const stats = this.runStats();
    const pullRadius = Math.min(460, 85 * stats.pickupRadiusMult); // M2 magnet relic
    const remaining: PickupItem[] = [];
    for (const p of this.floor.pickups) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.05, dt);
      p.vy *= Math.pow(0.05, dt);

      const isAutoPickup =
        p.type === 'coin' ||
        p.type === 'gem' ||
        p.type === 'energy' ||
        p.type === 'heart' ||
        p.type === 'fragment';
      if (isAutoPickup) {
        const dx = this.player.x - p.x;
        const dy = this.player.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < pullRadius && dist > 1) {
          const pull = 280 * (1 - dist / (pullRadius + 15));
          p.x += (dx / dist) * pull * dt;
          p.y += (dy / dist) * pull * dt;
        }
        if (dist < 16) {
          if (p.type === 'coin') {
            this.runCoins += Math.max(1, Math.round(p.value * stats.dropMult)); // M2 goldMult folded
            audio.pickupCoin();
          } else if (p.type === 'gem') {
            this.runGems += Math.max(1, Math.round(p.value * stats.gemMult)); // M2 soulGemMult
            audio.pickupGem();
            this.addFloatingText(this.player.x, this.player.y - 22, `+${p.value} GEM`, '#38bdf8', 0.9);
          } else if (p.type === 'energy') {
            this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + p.value);
            audio.pickupCoin();
          } else if (p.type === 'fragment') {
            const fid = (p as PickupItem & { fragmentId?: string }).fragmentId;
            if (fid && !this.meta.storyFlags.fragments.includes(fid)) {
              this.meta.storyFlags.fragments.push(fid);
              const updated: MetaProgress = {
                ...this.meta,
                storyFlags: { ...this.meta.storyFlags },
              };
              this.meta = updated;
              this.callbacks.onMetaUpdate(updated);
              this.showBanner(fid, t('banner.fragmentFound'), 2.2);
              audio.pickupGem();
            }
          } else if (p.type === 'heart') {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + p.value);
            audio.pickupGem();
            this.addFloatingText(this.player.x, this.player.y - 22, `+${p.value} HP`, '#4ade80', 1);
          }
          gameBus.emit('pickup:collected', { kind: p.type });
          continue;
        }
      }
      remaining.push(p);
    }
    this.floor.pickups = remaining;
  }

  private updateParticles(dt: number) {
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.15, dt);
      p.vy *= Math.pow(0.15, dt);
      return p.life > 0;
    });

    this.floatingTexts = this.floatingTexts.filter((t) => {
      t.life -= dt;
      t.y += t.vy * dt;
      return t.life > 0;
    });

    this.slashArcs = this.slashArcs.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });

    this.afterImages = this.afterImages.filter((a) => {
      a.life -= dt;
      return a.life > 0;
    });

    this.dashWakes = this.dashWakes.filter((w) => {
      w.life -= dt;
      return w.life > 0;
    });

    this.lasers = this.lasers.filter((l) => {
      l.life -= dt;
      return l.life > 0;
    });

    this.muzzleFlashes = this.muzzleFlashes.filter((m) => {
      m.life -= dt;
      return m.life > 0;
    });

    this.casings = this.casings.filter((c) => {
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 120 * dt;
      c.vx *= Math.pow(0.2, dt);
      return c.life > 0;
    });

    this.impactFlashes = this.impactFlashes.filter((f) => {
      f.life -= dt;
      return f.life > 0;
    });

    this.shockwaves = this.shockwaves.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });
  }

  private spawnImpactFlash(x: number, y: number, color: string, size: number) {
    this.impactFlashes.push({
      x,
      y,
      color,
      size,
      life: 0.11,
      maxLife: 0.11,
      rot: Math.random() * Math.PI,
    });
  }

  private spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    duration: number = 0.25,
    lineWidth: number = 3
  ) {
    this.shockwaves.push({
      x,
      y,
      maxRadius,
      color,
      life: duration,
      maxLife: duration,
      lineWidth,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      const maxLife = 0.22 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: Math.random() < 0.5 ? 3 : 2,
        color,
        life: maxLife,
        maxLife,
        fade: true,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale: number = 1) {
    this.floatingTexts.push({
      x,
      y,
      vy: -34,
      text,
      color,
      life: 0.72,
      maxLife: 0.72,
      scale,
    });
  }

  private moveWithCollision(ent: { x: number; y: number; radius: number }, dx: number, dy: number) {
    const nx = ent.x + dx;
    if (!this.collidesAt(nx, ent.y, ent.radius)) {
      ent.x = nx;
    }
    const ny = ent.y + dy;
    if (!this.collidesAt(ent.x, ny, ent.radius)) {
      ent.y = ny;
    }
  }

  private collidesAt(x: number, y: number, r: number): boolean {
    const pts = [
      [x - r, y - r],
      [x + r, y - r],
      [x - r, y + r],
      [x + r, y + r],
    ];
    for (const [px, py] of pts) {
      if (this.isSolidTileAt(px, py)) return true;
    }
    if (this.collidesWithLockedDoor(x, y, r)) return true;
    if (this.collidesWithSolidProp(x, y, r)) return true;
    return false;
  }

  private isSolidTileAt(x: number, y: number): boolean {
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    if (ty < 0 || ty >= this.floor.height || tx < 0 || tx >= this.floor.width) return true;
    const t = this.floor.tiles[ty][tx];
    return t === 0 || t === 2;
  }

  private collidesWithLockedDoor(x: number, y: number, r: number): boolean {
    for (const room of this.floor.rooms) {
      if (!room.active) continue;
      for (const door of room.doors) {
        const hw = door.horizontal ? 48 : 8;
        const hh = door.horizontal ? 8 : 48;
        if (Math.abs(x - door.x) < hw + r && Math.abs(y - door.y) < hh + r) {
          return true;
        }
      }
    }
    return false;
  }

  private collidesWithSolidProp(x: number, y: number, r: number): boolean {
    for (const p of this.floor.props) {
      if (!p.solid) continue;
      if (Math.abs(x - p.x) < p.w / 2 + r - 3 && Math.abs(y - p.y) < p.h / 2 + r - 3) {
        return true;
      }
    }
    return false;
  }

  private getRoomContaining(x: number, y: number): RoomDef | null {
    const tx = x / TILE_SIZE;
    const ty = y / TILE_SIZE;
    for (const r of this.floor.rooms) {
      if (tx >= r.tx && tx <= r.tx + r.tw && ty >= r.ty && ty <= r.ty + r.th) {
        return r;
      }
    }
    return null;
  }

  private angleDiff(a: number, b: number): number {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // ==================== 32-BIT HIGH-DENSITY PIXEL RENDERER ====================
  private drawSoftShadow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    alpha: number = 0.52
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    const grad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
    grad.addColorStop(0, `rgba(4, 6, 12, ${alpha})`);
    grad.addColorStop(0.62, `rgba(4, 6, 12, ${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(4, 6, 12, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** M5-B 无障碍/防晕动：settings.screenShake === false 时全震屏归零。 */
  private screenShakeEnabled(): boolean {
    return this.meta.settings?.screenShake !== false;
  }

  private render() {
    const ctx = this.ctx;
    const cw = this.canvas.clientWidth;
    const ch = this.canvas.clientHeight;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = '#090a0f';
    ctx.fillRect(0, 0, cw, ch);

    // M5-B accessibility: screenShake off → zero camera offset (all channels).
    const shakeAllowed = this.shakeMag > 0 && this.screenShakeEnabled();
    const shakeX = shakeAllowed ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY = shakeAllowed ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

    const activeZoom = this.getActiveZoom();

    // 1. Base Lit World Geometry & Entities
    ctx.save();
    ctx.translate(Math.round(cw / 2 + shakeX), Math.round(ch / 2 + shakeY));
    ctx.scale(activeZoom, activeZoom);
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

    this.renderTiles(ctx, cw, ch);
    this.renderHazards(ctx);
    this.renderDoors(ctx);
    this.renderWallTorches(ctx);
    this.renderProps(ctx);
    this.renderPickups(ctx);
    this.renderCasings(ctx);
    this.renderAfterImages(ctx);
    this.renderPet(ctx);
    this.renderEnemies(ctx);
    this.renderPlayer(ctx);
    ctx.restore();

    // 2. Real-Time 32-Bit Dynamic Lighting & Shadow Lightmap (Multiply Pass)
    this.renderDynamicLightmap(ctx, cw, ch, shakeX, shakeY);

    // 3. Self-Luminous Emissive VFX, Projectiles, Bloom & Combat Callouts (Above Shadows)
    ctx.save();
    ctx.translate(Math.round(cw / 2 + shakeX), Math.round(ch / 2 + shakeY));
    ctx.scale(activeZoom, activeZoom);
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

    this.renderAutoAimReticle(ctx);
    this.renderDashWakes(ctx);
    this.renderSlashArcs(ctx);
    this.renderMuzzleFlashes(ctx);
    this.renderLasers(ctx);
    this.renderProjectiles(ctx);
    this.renderImpactFlashes(ctx);
    this.renderShockwaves(ctx);
    this.renderEmissiveBloom(ctx);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);
    this.renderWorldLabels(ctx);
    // V1-Live-Stage: 说话者头顶像素演出气泡（世界空间，随镜头推近）。
    this.renderStageEmote(ctx);
    ctx.restore();

    // 4. Subtle Cinematic Vignette & Crosshair
    this.renderVignette(ctx, cw, ch);

    // V1-A cutsceneFx shared white-flash (full-screen additive)
    if (this.screenFlashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, this.screenFlashTimer * 3.2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    if (this.mode !== 'TITLE_MENU' && !this.isPaused) {
      this.renderCrosshair(ctx);
    }
  }

  private renderTiles(ctx: CanvasRenderingContext2D, cw: number, ch: number) {
    const activeZoom = this.getActiveZoom();
    const viewW = cw / activeZoom;
    const viewH = ch / activeZoom;
    const minTx = Math.max(0, Math.floor((this.camX - viewW / 2) / TILE_SIZE) - 1);
    const maxTx = Math.min(this.floor.width - 1, Math.ceil((this.camX + viewW / 2) / TILE_SIZE) + 1);
    const minTy = Math.max(0, Math.floor((this.camY - viewH / 2) / TILE_SIZE) - 1);
    const maxTy = Math.min(this.floor.height - 1, Math.ceil((this.camY + viewH / 2) / TILE_SIZE) + 1);

    const b = this.floor.biome;
    const floorKey = (this.floor.themeKey || b.id) as TileAtlasBiome;
    const wallKey = (this.floor.isHub ? 'hub' : (this.floor.themeKey || b.id)) as TileAtlasBiome;
    const stoneFloorAtlas = getBiomeFloorAtlas(floorKey) || getBiomeFloorAtlas(b.id);
    const hubFloorAtlas = getBiomeFloorAtlas('hub');
    const wallAtlas = getBiomeWallAtlas(wallKey) || getBiomeWallAtlas(this.floor.isHub ? 'hub' : b.id);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const t = this.floor.tiles[ty][tx];
        if (t === 0) continue;
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;
        const hash = Math.abs((tx * 73 + ty * 31) ^ (tx * 13)) % 16;
        const sx = (((tx % 4) + 4) % 4) * TILE_ATLAS_CELL;
        const sy = (((ty % 4) + 4) % 4) * TILE_ATLAS_CELL;

        if (t === 1 || t === 3) {
          const atlas = t === 3 ? hubFloorAtlas : stoneFloorAtlas;
          if (atlas) {
            ctx.drawImage(atlas, sx, sy, TILE_ATLAS_CELL, TILE_ATLAS_CELL, px, py, TILE_SIZE, TILE_SIZE);
          } else {
            ctx.fillStyle =
              t === 3
                ? (tx + ty) % 2 === 0
                  ? '#63452b'
                  : '#583c24'
                : hash % 5 === 0
                  ? b.floorC
                  : (tx + ty) % 2 === 0
                    ? b.floorA
                    : b.floorB;
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          }

          // Subtle organic floor mottling & weathered stone/plank tonal variation
          if (hash === 2 || hash === 10) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.11)';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          } else if (hash === 6) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          }

          // Warm horizontal oak plank seams in Sanctuary Hub (matches README Screenshot 3)
          if (t === 3) {
            ctx.fillStyle = 'rgba(34, 18, 8, 0.34)';
            ctx.fillRect(px, py + 7, TILE_SIZE, 1);
            ctx.fillRect(px, py + 15, TILE_SIZE, 1);
            ctx.fillRect(px, py + 23, TILE_SIZE, 1);
            ctx.fillRect(px, py + 31, TILE_SIZE, 1);
            // Staggered vertical board joints & tiny iron nails
            const jointX = ((tx * 11 + ty * 17) % 24) + 4;
            ctx.fillRect(px + jointX, py + ((ty % 2) * 8), 1, 8);
            ctx.fillRect(px + ((jointX + 14) % 28) + 2, py + 16, 1, 8);
          }

          // Subtle biome cracks & scattered floor rubble / broken terracotta shards
          if (t === 1 && hash === 4 && b.id === 'frost') {
            ctx.fillStyle = 'rgba(103, 210, 255, 0.25)';
            ctx.fillRect(px + 8, py + 9, 11, 2);
            ctx.fillRect(px + 17, py + 11, 2, 8);
          } else if (t === 1 && hash === 4 && b.id === 'citadel') {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.34)';
            ctx.fillRect(px + 6, py + 14, 12, 2);
            ctx.fillRect(px + 14, py + 16, 2, 6);
          } else if (t === 1 && (hash === 13 || hash === 7) && !this.floor.isHub) {
            // Weathered stone rubble, skull chip & broken terracotta pot shards (Screenshot 1)
            ctx.fillStyle = 'rgba(12, 14, 20, 0.6)';
            ctx.fillRect(px + 9, py + 20, 4, 3);
            ctx.fillRect(px + 20, py + 11, 3, 2);
            ctx.fillStyle = hash === 7 ? 'rgba(154, 88, 51, 0.55)' : 'rgba(218, 212, 200, 0.45)';
            ctx.fillRect(px + 9, py + 19, 3, 2);
            ctx.fillRect(px + 20, py + 10, 2, 1.5);
          }

          // Deep 2.5D Wall-to-Floor Ambient Occlusion Gradients!
          const wallN = ty > 0 && this.floor.tiles[ty - 1][tx] === 2;
          const wallS = ty + 1 < this.floor.height && this.floor.tiles[ty + 1][tx] === 2;
          const wallW = tx > 0 && this.floor.tiles[ty][tx - 1] === 2;
          const wallE = tx + 1 < this.floor.width && this.floor.tiles[ty][tx + 1] === 2;

          if (wallN) {
            const g = ctx.createLinearGradient(px, py, px, py + 18);
            g.addColorStop(0, 'rgba(4, 6, 12, 0.66)');
            g.addColorStop(0.55, 'rgba(4, 6, 12, 0.24)');
            g.addColorStop(1, 'rgba(4, 6, 12, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(px, py, TILE_SIZE, 18);
          }
          if (wallS) {
            const g = ctx.createLinearGradient(px, py + TILE_SIZE, px, py + TILE_SIZE - 10);
            g.addColorStop(0, 'rgba(4, 6, 12, 0.45)');
            g.addColorStop(1, 'rgba(4, 6, 12, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(px, py + TILE_SIZE - 10, TILE_SIZE, 10);
          }
          if (wallW) {
            const g = ctx.createLinearGradient(px, py, px + 13, py);
            g.addColorStop(0, 'rgba(4, 6, 12, 0.48)');
            g.addColorStop(1, 'rgba(4, 6, 12, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(px, py, 13, TILE_SIZE);
          }
          if (wallE) {
            const g = ctx.createLinearGradient(px + TILE_SIZE, py, px + TILE_SIZE - 13, py);
            g.addColorStop(0, 'rgba(4, 6, 12, 0.48)');
            g.addColorStop(1, 'rgba(4, 6, 12, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(px + TILE_SIZE - 13, py, 13, TILE_SIZE);
          }
        } else if (t === 2) {
          const floorBelow =
            ty + 1 < this.floor.height &&
            (this.floor.tiles[ty + 1][tx] === 1 || this.floor.tiles[ty + 1][tx] === 3);
          const wallAbove = ty > 0 && this.floor.tiles[ty - 1][tx] === 2;
          const floorAbove =
            ty > 0 && (this.floor.tiles[ty - 1][tx] === 1 || this.floor.tiles[ty - 1][tx] === 3);

          if (wallAtlas) {
            ctx.drawImage(wallAtlas, sx, sy, TILE_ATLAS_CELL, TILE_ATLAS_CELL, px, py, TILE_SIZE, TILE_SIZE);

            if (floorBelow) {
              // True 2.5D Front-Facing Stone Wall: lit stone crown + vertical depth shading on lower courses
              const wallGrad = ctx.createLinearGradient(px, py, px, py + TILE_SIZE);
              wallGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
              wallGrad.addColorStop(0.28, 'rgba(0, 0, 0, 0.04)');
              wallGrad.addColorStop(1, 'rgba(4, 6, 12, 0.46)');
              ctx.fillStyle = wallGrad;
              ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

              // Top parapet ledge bevel
              if (!wallAbove) {
                ctx.fillStyle = '#090b10';
                ctx.fillRect(px, py, TILE_SIZE, 2);
                ctx.fillStyle = 'rgba(220, 232, 248, 0.2)';
                ctx.fillRect(px, py + 2, TILE_SIZE, 2);
              }
              // Crisp dark stone base seam where wall meets floor
              ctx.fillStyle = '#090b10';
              ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
            } else {
              // Roof / Side Parapet Cap — richly darkened so room silhouette pops cleanly!
              ctx.fillStyle = this.floor.isHub && ty === 2 ? 'rgba(18, 22, 32, 0.14)' : 'rgba(8, 10, 16, 0.44)';
              ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
              if (floorAbove || (this.floor.isHub && ty === 2)) {
                ctx.fillStyle = '#090b10';
                ctx.fillRect(px, py, TILE_SIZE, 2);
                ctx.fillStyle = 'rgba(215, 228, 245, 0.18)';
                ctx.fillRect(px, py + 2, TILE_SIZE, 2);
              }
            }
          } else {
            ctx.fillStyle = b.wallFace;
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = b.wallTop;
            ctx.fillRect(px, py, TILE_SIZE, 14);
            ctx.fillStyle = b.wallBorder;
            ctx.fillRect(px, py, TILE_SIZE, 2);
            ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
          }

          // Front-facing northern wall accents (recessed iron grates, Frost ceiling icicles, Sanctuary heraldic banners)
          if (floorBelow) {
            if (b.id === 'catacombs' && (hash === 2 || hash === 11) && !this.floor.isHub) {
              ctx.fillStyle = '#07080d';
              ctx.fillRect(px + 6, py + 11, 20, 14);
              ctx.strokeStyle = '#334155';
              ctx.lineWidth = 1.5;
              ctx.strokeRect(px + 6, py + 11, 20, 14);
              ctx.fillStyle = '#475569';
              ctx.fillRect(px + 10, py + 12, 2, 12);
              ctx.fillRect(px + 15, py + 12, 2, 12);
              ctx.fillRect(px + 20, py + 12, 2, 12);
            } else if (b.id === 'frost' && !this.floor.isHub) {
              // Hanging jagged glacial ceiling icicles along Frost Crypt north wall edge (Screenshot 2!)
              if (hash % 2 === 0) {
                const icicles = [
                  [px + 4, 7 + (hash % 4) * 2],
                  [px + 13, 10 + (hash % 3) * 3],
                  [px + 23, 6 + ((hash + 1) % 4) * 2],
                ];
                for (const [ix, ih] of icicles) {
                  ctx.fillStyle = '#0c4a6e';
                  ctx.beginPath();
                  ctx.moveTo(ix - 3, py + 1);
                  ctx.lineTo(ix + 4, py + 1);
                  ctx.lineTo(ix + 0.5, py + ih + 2);
                  ctx.closePath();
                  ctx.fill();
                  ctx.fillStyle = '#7dd3fc';
                  ctx.beginPath();
                  ctx.moveTo(ix - 2, py + 1);
                  ctx.lineTo(ix + 3, py + 1);
                  ctx.lineTo(ix + 0.5, py + ih);
                  ctx.closePath();
                  ctx.fill();
                  ctx.fillStyle = '#e0f2fe';
                  ctx.fillRect(ix - 1, py + 1, 2, Math.max(2, ih * 0.45));
                }
              }
            } else if (this.floor.isHub && (tx === 4 || tx === 14)) {
              // Sanctuary Hanging Heraldic Wall Banners: Left = Red Anvil Crest (above tool bin), Right = Navy Sword Crest (above armory)
              const bx = px + 6;
              const by = py - 14;
              // Wooden cross-rod + gold finials
              ctx.fillStyle = '#0c0b0e';
              ctx.fillRect(bx - 3, by - 1, 28, 4);
              ctx.fillStyle = '#b45309';
              ctx.fillRect(bx - 2, by, 26, 2);
              ctx.fillStyle = '#fde047';
              ctx.fillRect(bx - 3, by, 2, 2);
              ctx.fillRect(bx + 23, by, 2, 2);

              // V-cut hanging cloth
              ctx.fillStyle = '#0e0c10';
              ctx.beginPath();
              ctx.moveTo(bx, by + 3);
              ctx.lineTo(bx + 22, by + 3);
              ctx.lineTo(bx + 22, by + 28);
              ctx.lineTo(bx + 11, by + 36);
              ctx.lineTo(bx, by + 28);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = tx === 4 ? '#991b1b' : '#1e3a8a';
              ctx.beginPath();
              ctx.moveTo(bx + 2, by + 4);
              ctx.lineTo(bx + 20, by + 4);
              ctx.lineTo(bx + 20, by + 27);
              ctx.lineTo(bx + 11, by + 34);
              ctx.lineTo(bx + 2, by + 27);
              ctx.closePath();
              ctx.fill();

              // Gold inner trim
              ctx.strokeStyle = '#d97706';
              ctx.lineWidth = 1;
              ctx.stroke();

              // Gold crest emblem (left = anvil, right = upright sword)
              ctx.fillStyle = '#fbbf24';
              if (tx === 4) {
                ctx.fillRect(bx + 6, by + 12, 10, 3);
                ctx.fillRect(bx + 8, by + 15, 6, 4);
                ctx.fillRect(bx + 7, by + 19, 8, 2);
              } else {
                ctx.fillRect(bx + 10, by + 9, 2, 14);
                ctx.fillRect(bx + 7, by + 19, 8, 2);
                ctx.fillRect(bx + 10, by + 23, 2, 2);
              }
            }
          }
        }
      }
    }

    // Intricate 4-corner silver-white cobwebs in Catacombs rooms (Screenshot 1!)
    if (!this.floor.isHub && b.id === 'catacombs') {
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
      ctx.lineWidth = 1;
      for (const room of this.floor.rooms) {
        const lx = room.tx * TILE_SIZE;
        const rx = (room.tx + room.tw) * TILE_SIZE;
        const ty = room.ty * TILE_SIZE;
        const by = (room.ty + room.th) * TILE_SIZE;
        const drawWeb = (cx: number, cy: number, dx: number, dy: number) => {
          ctx.beginPath();
          // Radial anchor strands
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * 28, cy + dy * 28);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * 32, cy + dy * 11);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * 11, cy + dy * 32);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * 34, cy + dy * 2);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * 2, cy + dy * 34);
          // Curved concentric web rings
          for (const rad of [9, 17, 26]) {
            ctx.moveTo(cx + dx * rad, cy);
            ctx.quadraticCurveTo(cx + dx * rad * 0.68, cy + dy * rad * 0.68, cx, cy + dy * rad);
          }
          ctx.stroke();
        };
        drawWeb(lx, ty, 1, 1);
        drawWeb(rx, ty, -1, 1);
        drawWeb(lx, by, 1, -1);
        drawWeb(rx, by, -1, -1);
      }
      ctx.restore();
    }

    // Frost Crypt Boss Arena: Central Fractured Glacial Floor Chasm Decal (Screenshot 2!)
    if (!this.floor.isHub && b.id === 'frost') {
      for (const room of this.floor.rooms) {
        if (room.type !== 'boss') continue;
        const cx = (room.tx + room.tw / 2) * TILE_SIZE;
        const cy = (room.ty + room.th / 2) * TILE_SIZE + 56;
        ctx.save();
        // Jagged abyssal ice chasm fissure silhouette (purely visual floor storytelling)
        ctx.fillStyle = '#081728';
        ctx.beginPath();
        ctx.moveTo(cx - 118, cy - 16);
        ctx.lineTo(cx - 82, cy - 34);
        ctx.lineTo(cx - 38, cy - 22);
        ctx.lineTo(cx + 8, cy - 38);
        ctx.lineTo(cx + 58, cy - 28);
        ctx.lineTo(cx + 114, cy - 14);
        ctx.lineTo(cx + 92, cy + 16);
        ctx.lineTo(cx + 48, cy + 40);
        ctx.lineTo(cx - 14, cy + 32);
        ctx.lineTo(cx - 78, cy + 34);
        ctx.closePath();
        ctx.fill();

        // Organic jagged shattered glacial stone slabs inside the fissure
        const polySlabs: Array<Array<[number, number]>> = [
          [
            [cx - 88, cy - 8],
            [cx - 48, cy - 22],
            [cx - 26, cy - 4],
            [cx - 44, cy + 14],
            [cx - 82, cy + 12],
          ],
          [
            [cx - 22, cy - 18],
            [cx + 18, cy - 28],
            [cx + 34, cy - 4],
            [cx + 10, cy + 10],
            [cx - 24, cy + 4],
          ],
          [
            [cx + 38, cy - 16],
            [cx + 88, cy - 12],
            [cx + 82, cy + 10],
            [cx + 44, cy + 14],
            [cx + 30, cy - 2],
          ],
          [
            [cx - 56, cy + 14],
            [cx - 14, cy + 8],
            [cx - 2, cy + 28],
            [cx - 48, cy + 30],
          ],
          [
            [cx + 6, cy + 12],
            [cx + 52, cy + 16],
            [cx + 42, cy + 34],
            [cx + 4, cy + 28],
          ],
        ];
        for (const pts of polySlabs) {
          // Deep abyssal slab thickness edge
          ctx.fillStyle = '#142c47';
          ctx.beginPath();
          pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py + 4) : ctx.lineTo(px, py + 4)));
          ctx.closePath();
          ctx.fill();

          // Top frosted stone surface
          ctx.fillStyle = '#2c537a';
          ctx.beginPath();
          pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
          ctx.closePath();
          ctx.fill();

          // Crisp icy top-edge specular highlight & dark crack border
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          ctx.lineTo(pts[1][0], pts[1][1]);
          ctx.stroke();

          ctx.strokeStyle = '#06111f';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
          ctx.closePath();
          ctx.stroke();
        }

        // Sharp jagged radiating ice fractures outward from the chasm rim
        ctx.strokeStyle = '#091d33';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 114, cy - 15);
        ctx.lineTo(cx - 134, cy - 24);
        ctx.lineTo(cx - 152, cy - 20);
        ctx.moveTo(cx + 110, cy - 13);
        ctx.lineTo(cx + 136, cy - 22);
        ctx.lineTo(cx + 156, cy - 16);
        ctx.moveTo(cx - 76, cy + 32);
        ctx.lineTo(cx - 96, cy + 44);
        ctx.lineTo(cx - 114, cy + 42);
        ctx.moveTo(cx + 46, cy + 38);
        ctx.lineTo(cx + 68, cy + 50);
        ctx.lineTo(cx + 88, cy + 48);
        ctx.stroke();

        // Subtle cyan subterranean mist rising through the fissures
        const chasmGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 128);
        chasmGlow.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
        chasmGlow.addColorStop(0.7, 'rgba(14, 165, 233, 0.06)');
        chasmGlow.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = chasmGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, 128, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Sanctuary Hub: Glowing Norse-Rune Portal Cyan Floor Light Spill + Ornate Navy-Blue Green-Trimmed Rug (Screenshot 3!)
    if (this.floor.isHub) {
      // Bright cyan light cone spilling southward across the warm oak planks from the portal arch
      const portalX = 9.5 * TILE_SIZE;
      const portalBaseY = 4.05 * TILE_SIZE;
      const spill = ctx.createRadialGradient(portalX, portalBaseY, 10, portalX, portalBaseY + 26, 94);
      spill.addColorStop(0, 'rgba(135, 238, 255, 0.56)');
      spill.addColorStop(0.48, 'rgba(56, 189, 248, 0.25)');
      spill.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = spill;
      ctx.beginPath();
      ctx.moveTo(portalX - 36, portalBaseY - 2);
      ctx.lineTo(portalX + 36, portalBaseY - 2);
      ctx.lineTo(portalX + 86, portalBaseY + 78);
      ctx.lineTo(portalX - 86, portalBaseY + 78);
      ctx.closePath();
      ctx.fill();

      // Compact centered ornate navy-blue woven rug matching README Screenshot 3 hero-to-rug ratio
      const rx = 6.85 * TILE_SIZE;
      const ry = 6.18 * TILE_SIZE;
      const rw = 5.3 * TILE_SIZE;
      const rh = 3.28 * TILE_SIZE;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fillRect(rx - 2, ry + 3, rw + 4, rh + 3);
      ctx.fillStyle = '#1f2c47';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#2f6d50';
      ctx.lineWidth = 4.5;
      ctx.strokeRect(rx + 4, ry + 4, rw - 8, rh - 8);
      ctx.strokeStyle = '#4f9a74';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(rx + 8.5, ry + 8.5, rw - 17, rh - 17);
      // Corner ornamental scroll notches
      const corners = [
        [rx + 8.5, ry + 8.5],
        [rx + rw - 15.5, ry + 8.5],
        [rx + 8.5, ry + rh - 15.5],
        [rx + rw - 15.5, ry + rh - 15.5],
      ];
      ctx.strokeStyle = '#4f9a74';
      for (const [cx, cy] of corners) {
        ctx.strokeRect(cx, cy, 7, 7);
      }
    }

    // Merchant ornate velvet display carpet
    for (const room of this.floor.rooms) {
      if (room.type === 'merchant') {
        const cx = (room.tx + room.tw / 2) * TILE_SIZE;
        const cy = (room.ty + room.th / 2) * TILE_SIZE;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(cx - 106, cy - 20, 212, 60);
        ctx.fillStyle = '#2d1e42';
        ctx.fillRect(cx - 104, cy - 22, 208, 56);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 101, cy - 19, 202, 50);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 96, cy - 14, 192, 40);
      }
    }
  }

  private renderDoors(ctx: CanvasRenderingContext2D) {
    for (const room of this.floor.rooms) {
      for (const door of room.doors) {
        if (room.active) {
          ctx.fillStyle = '#0e0f15';
          if (door.horizontal) {
            ctx.fillRect(door.x - 48, door.y - 6, 96, 12);
            ctx.fillStyle = '#b45309';
            for (let bx = -42; bx <= 42; bx += 12) {
              ctx.fillRect(door.x + bx, door.y - 6, 6, 12);
              ctx.fillStyle = '#fde68a';
              ctx.fillRect(door.x + bx + 1, door.y - 5, 2, 10);
              ctx.fillStyle = '#b45309';
            }
          } else {
            ctx.fillRect(door.x - 6, door.y - 48, 12, 96);
            ctx.fillStyle = '#b45309';
            for (let by = -42; by <= 42; by += 12) {
              ctx.fillRect(door.x - 6, door.y + by, 12, 6);
              ctx.fillStyle = '#fde68a';
              ctx.fillRect(door.x - 5, door.y + by + 1, 10, 2);
              ctx.fillStyle = '#b45309';
            }
          }
        } else {
          ctx.fillStyle = 'rgba(180, 140, 72, 0.22)';
          if (door.horizontal) {
            ctx.fillRect(door.x - 44, door.y - 3, 88, 6);
          } else {
            ctx.fillRect(door.x - 3, door.y - 44, 6, 88);
          }
        }
      }
    }
  }

  private renderWallTorches(ctx: CanvasRenderingContext2D) {
    const flicker = Math.sin(this.worldTime * 12) * 1.2 + Math.cos(this.worldTime * 21) * 0.8;
    const useTorchSprite = hasRichSprite('torch');
    const torchSpr = useTorchSprite ? getEntitySprite('torch') : null;

    for (const room of this.floor.rooms) {
      for (const torch of room.torches) {
        if (torchSpr) {
          ctx.drawImage(
            torchSpr.canvas,
            Math.round(torch.x - torchSpr.w / 2),
            Math.round(torch.y - torchSpr.h / 2 - 4),
            torchSpr.w,
            torchSpr.h
          );
        } else {
          ctx.fillStyle = '#14151c';
          ctx.fillRect(torch.x - 5, torch.y - 4, 10, 10);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(torch.x - 3, torch.y - 2, 6, 6);
          ctx.fillStyle = this.floor.biome.accent;
          ctx.fillRect(torch.x - 4, torch.y - 10, 8, 8);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(torch.x - 2, torch.y - 8 - (flicker > 0 ? 1 : 0), 4, 5);
        }
      }
    }
  }

  private renderProps(ctx: CanvasRenderingContext2D) {
    // M2: secret walls (dark rune-sealed blocks; removed when unlocked)
    for (const p of this.floor.props) {
      if (p.type !== 'secret_wall') continue;
      ctx.fillStyle = '#141019';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#3d2a5c';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      ctx.fillStyle = '#7c5cbf';
      ctx.fillRect(p.x + p.w / 2 - 3, p.y + p.h / 2 - 3, 6, 6);
    }

    const sorted = [...this.floor.props].sort((a, b) => a.y - b.y);
    const isFrost = !this.floor.isHub && this.floor.biome.id === 'frost';

    for (const p of sorted) {
      if (p.type === 'portal_hub') {
        // Tall Curved Glowing Norse-Rune Stone Portal Arch (README Screenshot 3!)
        const pulse = 0.85 + Math.sin(this.worldTime * 3.8) * 0.15;
        this.drawSoftShadow(ctx, p.x, p.y + 8, 52, 10, 0.54);

        if (hasRichSprite('portal_hub')) {
          const spr = getEntitySprite('portal_hub');
          const drawY = Math.round(p.y + 12 - spr.h);
          ctx.drawImage(spr.canvas, Math.round(p.x - spr.w / 2), drawY, spr.w, spr.h);
        } else {
          ctx.fillStyle = '#14151c';
          ctx.fillRect(p.x - 48, p.y - 68, 96, 76);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(p.x - 44, p.y - 64, 88, 70);
        }

        // Radiant animated swirling cyan portal core + glowing Norse runes along the stone arch
        ctx.save();
        const coreGrad = ctx.createRadialGradient(p.x, p.y - 24, 5, p.x, p.y - 24, 34);
        coreGrad.addColorStop(0, `rgba(224, 252, 255, ${(0.95 * pulse).toFixed(2)})`);
        coreGrad.addColorStop(0.55, `rgba(56, 189, 248, ${(0.72 * pulse).toFixed(2)})`);
        coreGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 24, 25, 34, 0, 0, Math.PI * 2);
        ctx.fill();

        // Carved glowing Norse rune glyphs arcing around the stone frame
        const runes = ['R', 'F', 'P', 'T', 'N', 'K', 'S'];
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(125, 238, 255, ${(0.86 * pulse).toFixed(2)})`;
        for (let i = 0; i < runes.length; i++) {
          const a = Math.PI + (i / (runes.length - 1)) * Math.PI;
          const rx = p.x + Math.cos(a) * 39;
          const ry = p.y - 18 + Math.sin(a) * 43;
          ctx.fillText(runes[i], rx, ry);
        }
        ctx.restore();
      } else if (p.type === 'tool_bin') {
        // Sanctuary Stone & Iron Blacksmith Tool Bin beside the Forge (Screenshot 3)
        this.drawSoftShadow(ctx, p.x, p.y + 12, 19, 6, 0.5);
        const bx = Math.round(p.x - 16);
        const by = Math.round(p.y - 16);
        ctx.fillStyle = '#0d0f14';
        ctx.fillRect(bx - 1, by + 5, 34, 25);
        ctx.fillStyle = '#475569';
        ctx.fillRect(bx, by + 6, 32, 23);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(bx + 1, by + 6, 30, 5);
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx, by + 23, 32, 6);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(bx + 3, by + 11, 26, 11);
        // Protruding blacksmith hammer, tongs & iron pincers
        ctx.fillStyle = '#0e0a08';
        ctx.fillRect(bx + 5, by - 7, 10, 6);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(bx + 8, by - 4, 4, 17);
        ctx.fillRect(bx + 16, by - 6, 3, 18);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(bx + 6, by - 6, 8, 4);
        ctx.fillRect(bx + 22, by - 4, 3, 16);
        ctx.fillRect(bx + 20, by - 6, 7, 3);
      } else if (p.type === 'small_desk') {
        // Small wooden desk with drawer & curled parchment left of Portal (Screenshot 3)
        this.drawSoftShadow(ctx, p.x, p.y + 14, 23, 6, 0.5);
        const dx = Math.round(p.x - 20);
        const dy = Math.round(p.y - 16);
        ctx.fillStyle = '#0e0a08';
        ctx.fillRect(dx - 1, dy - 1, 42, 32);
        // Desktop
        ctx.fillStyle = '#854d27';
        ctx.fillRect(dx, dy, 40, 15);
        ctx.fillStyle = '#a8693c';
        ctx.fillRect(dx + 1, dy + 1, 38, 3);
        // Front drawer panel & iron pull
        ctx.fillStyle = '#5c3418';
        ctx.fillRect(dx + 2, dy + 15, 36, 9);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(dx + 18, dy + 19, 5, 2);
        // Legs
        ctx.fillStyle = '#45240f';
        ctx.fillRect(dx + 2, dy + 24, 5, 6);
        ctx.fillRect(dx + 33, dy + 24, 5, 6);
        // Curled parchment note on desk
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(dx + 21, dy + 2, 13, 11);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(dx + 23, dy + 5, 9, 1.5);
        ctx.fillRect(dx + 23, dy + 8, 6, 1.5);
      } else if (p.type === 'side_table') {
        // Vertical wooden parchment side table with inkwell & scroll in bottom-right corner (Screenshot 3)
        this.drawSoftShadow(ctx, p.x, p.y + 30, 17, 7, 0.52);
        const tx = Math.round(p.x - 14);
        const ty = Math.round(p.y - 32);
        ctx.fillStyle = '#0e0a08';
        ctx.fillRect(tx - 1, ty - 1, 30, 64);
        ctx.fillStyle = '#854d27';
        ctx.fillRect(tx, ty, 28, 54);
        ctx.fillStyle = '#a8693c';
        ctx.fillRect(tx + 1, ty + 1, 26, 4);
        ctx.fillStyle = '#5c3418';
        ctx.fillRect(tx, ty + 52, 28, 6);
        ctx.fillStyle = '#45240f';
        ctx.fillRect(tx + 2, ty + 58, 5, 5);
        ctx.fillRect(tx + 21, ty + 58, 5, 5);
        // Inkpot & silver bowl at top + parchment sheet below
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(tx + 5, ty + 7, 6, 6);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(tx + 15, ty + 6, 8, 8);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(tx + 5, ty + 21, 18, 22);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(tx + 7, ty + 26, 13, 1.5);
        ctx.fillRect(tx + 7, ty + 31, 11, 1.5);
        ctx.fillRect(tx + 7, ty + 36, 12, 1.5);
      } else if (p.type === 'wood_chest_tall') {
        // Tall arched barrel-lid wooden trunk chest in bottom-left Sanctuary corner (Screenshot 3)
        this.drawSoftShadow(ctx, p.x, p.y + 20, 19, 6.5, 0.52);
        const cx = Math.round(p.x - 15);
        const cy = Math.round(p.y - 22);
        ctx.fillStyle = '#0e0a08';
        ctx.fillRect(cx - 1, cy + 4, 32, 39);
        ctx.beginPath();
        ctx.arc(p.x, cy + 8, 16, Math.PI, 0);
        ctx.fill();
        // Arched wooden dome lid
        ctx.fillStyle = '#b46f3c';
        ctx.beginPath();
        ctx.arc(p.x, cy + 9, 14, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#854d27';
        ctx.fillRect(cx + 1, cy + 9, 28, 32);
        // Vertical wood planks
        ctx.fillStyle = '#5c3418';
        ctx.fillRect(cx + 8, cy + 9, 2, 32);
        ctx.fillRect(cx + 20, cy + 9, 2, 32);
        // Horizontal bronze trim bands + center clasp
        ctx.fillStyle = '#d97706';
        ctx.fillRect(cx + 1, cy + 12, 28, 3);
        ctx.fillRect(cx + 1, cy + 34, 28, 3);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx + 12, cy + 19, 6, 7);
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(cx + 14, cy + 21, 2, 3);
      } else if (p.type === 'portal_hidden') {
        // V2-A 霜镜裂隙：冷雾椭圆 + 旋转裂隙弧（无精灵依赖，纯 canvas）。
        const t = this.worldTime;
        ctx.save();
        ctx.translate(p.x, p.y);
        const riftGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
        riftGrad.addColorStop(0, 'rgba(241,245,249,0.95)');
        riftGrad.addColorStop(0.55, 'rgba(186,230,253,0.5)');
        riftGrad.addColorStop(1, 'rgba(56,130,246,0)');
        ctx.fillStyle = riftGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, 20 + Math.sin(t * 2.6) * 2.5, 26 + Math.cos(t * 2.1) * 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226,232,240,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 13, 20 + Math.sin(t * 3.1) * 2, 0, t * 1.4, t * 1.4 + Math.PI * 1.5);
        ctx.stroke();
        ctx.restore();
      } else if (p.type === 'portal_exit') {
        const spin = this.worldTime * 2.2;
        if (hasRichSprite('portal_exit')) {
          const spr = getEntitySprite('portal_exit');
          const pulseScale = 1 + Math.sin(this.worldTime * 4) * 0.05;
          ctx.save();
          ctx.translate(Math.round(p.x), Math.round(p.y));
          ctx.rotate(spin * 0.45);
          ctx.scale(pulseScale, pulseScale);
          ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 18, spin, spin + Math.PI * 1.4);
          ctx.stroke();
          ctx.restore();
        }
      } else if (p.type === 'pillar') {
        this.drawSoftShadow(ctx, p.x + 2, p.y + p.h / 2 + 2, 22, 8, 0.58);
        if (hasRichSprite('pillar')) {
          const spr = getEntitySprite('pillar');
          const drawY = Math.round(p.y + p.h / 2 + 4 - spr.h);
          ctx.drawImage(spr.canvas, Math.round(p.x - spr.w / 2), drawY, spr.w, spr.h);
        } else {
          ctx.fillStyle = this.floor.biome.wallFace;
          ctx.fillRect(p.x - 14, p.y - 22, 28, 38);
          ctx.fillStyle = this.floor.biome.wallTop;
          ctx.fillRect(p.x - 16, p.y - 26, 32, 12);
          ctx.strokeStyle = '#101116';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x - 15, p.y - 26, 30, 42);
        }

        // Frost Crypt Pillars: icy frost sheen + glowing blue frost-candle/crystal cluster at pillar base (Screenshot 2!)
        if (isFrost) {
          const fPulse = 0.8 + Math.sin(this.worldTime * 5 + p.id) * 0.2;
          const by = p.y + p.h / 2 + 2;
          // Cyan light pool under pillar base
          const g = ctx.createRadialGradient(p.x, by, 3, p.x, by, 30);
          g.addColorStop(0, `rgba(125, 238, 255, ${(0.65 * fPulse).toFixed(2)})`);
          g.addColorStop(0.55, `rgba(56, 189, 248, ${(0.28 * fPulse).toFixed(2)})`);
          g.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, by, 30, 0, Math.PI * 2);
          ctx.fill();

          // Clustered glowing frost-candles at the base of the pillar
          const candles = [
            [-9, -3, 3, 7],
            [-4, 0, 3, 9],
            [2, -1, 3, 8],
            [8, -3, 3, 6],
          ];
          for (const [ox, oy, cw, ch] of candles) {
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(Math.round(p.x + ox), Math.round(by + oy - ch), cw, ch);
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(Math.round(p.x + ox + 1), Math.round(by + oy - ch - 2), 2, 3);
          }
        }
      } else if (p.type === 'anvil' && this.floor.isHub) {
        // Prominent Sanctuary Golden Anvil on its Stone Plinth with live forging sparks (Screenshot 3!)
        const spr = getEntitySprite('anvil');
        const anchorBottom = p.y + p.h / 2 + 2;
        this.drawSoftShadow(ctx, p.x, anchorBottom + 1, Math.max(30, spr.w * 0.52), 9, 0.58);
        const drawX = Math.round(p.x - spr.w / 2);
        const drawY = Math.round(anchorBottom - spr.h);
        ctx.drawImage(spr.canvas, drawX, drawY, spr.w, spr.h);

        // Animated golden sparks arcing gently off the hot anvil face
        ctx.save();
        for (let i = 0; i < 4; i++) {
          const t = (this.worldTime * 2.1 + i * 0.27) % 1;
          const dir = i % 2 === 0 ? 1 : -1;
          const sx = p.x + dir * (4 + t * 18) + Math.sin(i * 2.3) * 4;
          const sy = drawY + 12 - Math.sin(t * Math.PI) * 14 + t * 6;
          ctx.globalAlpha = Math.max(0, 1 - t);
          ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#fb923c';
          ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
        }
        ctx.restore();
      } else if (p.type === 'merchant_npc') {
        this.drawSoftShadow(ctx, p.x, p.y + 14, 15, 6, 0.55);
        renderArticulatedMerchant(ctx, p.x, p.y, this.player.x, this.player.y, this.worldTime);
      } else if (p.type === 'dummy') {
        this.drawSoftShadow(ctx, p.x, p.y + 13, 11, 5, 0.52);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(0.84, 0.84);
        renderArticulatedDummy(ctx, 0, 0, p.hitFlash, this.worldTime);
        ctx.restore();
      } else {
        const spr = getEntitySprite(p.type);
        const anchorBottom = p.y + p.h / 2 + 2;
        const drawX = Math.round(p.x - spr.w / 2);
        const drawY = Math.round(anchorBottom - spr.h);

        this.drawSoftShadow(ctx, p.x, anchorBottom - 1, Math.max(p.w, spr.w * 0.9) * 0.48, 6.5, 0.55);
        ctx.drawImage(spr.canvas, drawX, drawY, spr.w, spr.h);

        if (p.hitFlash > 0) {
          ctx.save();
          ctx.globalAlpha = 0.65;
          ctx.drawImage(spr.canvas, drawX, drawY, spr.w, spr.h);
          ctx.globalCompositeOperation = 'source-atop';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(drawX, drawY, spr.w, spr.h);
          ctx.restore();
        }
      }
    }
  }

  private renderWorldLabels(ctx: CanvasRenderingContext2D) {
    for (const p of this.floor.props) {
      if (p.label && (this.mode === 'HUB' || p.type === 'portal_exit' || p.type === 'chest' || p.type === 'merchant_npc')) {
        const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
        // Only reveal station labels when the hero walks close so the Sanctuary Hub stays uncluttered like Screenshot 3
        if (dist < (this.mode === 'HUB' ? 84 : 96)) {
          const spr = hasRichSprite(p.type) ? getEntitySprite(p.type) : null;
          const topY =
            p.type === 'portal_hub' && spr
              ? p.y + 14 - spr.h - 6
              : p.type === 'portal_exit' && spr
                ? p.y - spr.h / 2 - 8
                : spr
                  ? p.y + p.h / 2 + 2 - spr.h - 6
                  : p.y - p.h / 2 - 10;
          const labelText = tPropLabel(p.label);
          ctx.font = 'bold 7px "Press Start 2P", "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#090a0f';
          ctx.fillText(labelText, p.x + 1, topY + 1);
          ctx.fillStyle = dist < 62 && p.interactAction ? '#fde047' : '#e2e8f0';
          ctx.fillText(labelText, p.x, topY);
        }
      }
    }
  }

  private renderPickups(ctx: CanvasRenderingContext2D) {
    for (const p of this.floor.pickups) {
      const bob = Math.sin(this.worldTime * 4.5 + p.bobOffset) * 2.5;

      if (p.price && p.price > 0) {
        ctx.fillStyle = '#1b1d26';
        ctx.fillRect(p.x - 15, p.y + 4, 30, 8);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x - 15, p.y + 4, 30, 8);
      }

      this.drawSoftShadow(ctx, p.x, p.y + 9, 10, 4, 0.45);

      // V1-Exploration-Loop: 稀有度光柱（稀有蓝/史诗橙/传说红 + 证物琥珀）——
      // 纯函数 dropPillarSpec 判定，普通掉落不发光保持地面整洁。
      const pillar = dropPillarSpec({
        type: p.type,
        weaponRarity: p.weaponId ? WEAPON_MAP[p.weaponId]?.rarity : undefined,
      });
      if (pillar) {
        const baseY = p.y + 8;
        const grad = ctx.createLinearGradient(p.x, baseY, p.x, baseY - pillar.height);
        grad.addColorStop(0, `${pillar.color}66`);
        grad.addColorStop(0.55, `${pillar.color}2e`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(p.x - pillar.width / 2, baseY - pillar.height, pillar.width, pillar.height);
        ctx.fillStyle = `${pillar.color}b3`;
        ctx.fillRect(p.x - 1, baseY - pillar.height, 2, pillar.height);
      }

      if ((p.type === 'weapon' || p.type === 'shop_weapon') && p.weaponId) {
        const w = WEAPON_MAP[p.weaponId];
        if (w) {
          const glow = ctx.createRadialGradient(p.x, p.y + bob, 2, p.x, p.y + bob, 18);
          glow.addColorStop(0, `${RARITY_COLORS[w.rarity]}55`);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y + bob, 18, 0, Math.PI * 2);
          ctx.fill();

          const spr = getWeaponSprite(w.id);
          ctx.drawImage(spr.canvas, Math.round(p.x - spr.w / 2), Math.round(p.y - spr.h / 2 + bob), spr.w, spr.h);

          if (Math.hypot(p.x - this.player.x, p.y - this.player.y) < 48) {
            const wName = tWeapon(w).name;
            ctx.font = 'bold 8px "Press Start 2P", "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#090a0f';
            ctx.fillText(wName, p.x + 1, p.y - 22);
            ctx.fillStyle = RARITY_COLORS[w.rarity];
            ctx.fillText(wName, p.x, p.y - 23);

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(p.x - 5, p.y - 17);
            ctx.lineTo(p.x + 5, p.y - 17);
            ctx.lineTo(p.x, p.y - 11);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else {
        const sprKey =
          p.type === 'coin'
            ? 'coin'
            : p.type === 'gem'
              ? 'gem'
              : p.type === 'heart' || p.type === 'shop_heal'
                ? 'heart'
                : 'energy';
        const spr = getEntitySprite(sprKey);
        ctx.drawImage(spr.canvas, Math.round(p.x - spr.w / 2), Math.round(p.y - spr.h / 2 + bob), spr.w, spr.h);
        // V1-Exploration-Loop: 证物碎片靠近时紧凑双语文本标签。
        if (p.type === 'fragment' && p.fragmentId) {
          const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
          if (dist < 64) {
            const label =
              getLanguage() === 'zh' ? `碎片 ${p.fragmentId}` : `FRAGMENT ${p.fragmentId}`;
            ctx.font = 'bold 8px "Press Start 2P", "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#090a0f';
            ctx.fillText(label, p.x + 1, p.y - 20);
            ctx.fillStyle = '#fde047';
            ctx.fillText(label, p.x, p.y - 21);
          }
        }
      }

      if (p.price && p.price > 0) {
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090a0f';
        ctx.fillText(`${p.price}G`, p.x + 1, p.y + 23);
        ctx.fillStyle = this.runCoins >= p.price ? '#facc15' : '#f87171';
        ctx.fillText(`${p.price}G`, p.x, p.y + 22);
      }
    }
  }

  private renderHazards(ctx: CanvasRenderingContext2D) {
    for (const h of this.hazards) {
      if (h.kind === 'poison') {
        const g = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.radius);
        g.addColorStop(0, 'rgba(34, 197, 94, 0.5)');
        g.addColorStop(0.75, 'rgba(22, 163, 74, 0.3)');
        g.addColorStop(1, 'rgba(22, 163, 74, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (h.kind === 'meteor_telegraph' || h.kind === 'frost_nova') {
        const prog = 1 - h.timer / h.maxTimer;
        const col = h.kind === 'frost_nova' ? '56, 189, 248' : '239, 68, 68';
        ctx.fillStyle = `rgba(${col}, ${0.14 + prog * 0.25})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(${col}, 0.92)`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(h.x, h.y, Math.max(2, h.radius * prog), 0, Math.PI * 2);
        ctx.stroke();
      } else if (h.kind === 'ember') {
        // M5-B 余烬灼地：预警圈（脉动外环 + 填充）→ 灼烧（火焰渐变 + 火星）。
        const phase = emberPhaseFromTimer(h.timer, this.envModifier ?? undefined);
        if (phase.phase === 'telegraph') {
          const pulse = 0.55 + 0.45 * Math.sin(phase.progress * Math.PI * 6);
          ctx.fillStyle = `rgba(249, 115, 22, ${0.10 + phase.progress * 0.22})`;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.55 + 0.4 * pulse})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(h.x, h.y, Math.max(3, h.radius * phase.progress), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.4 + 0.5 * pulse})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          const g = ctx.createRadialGradient(h.x, h.y, 3, h.x, h.y, h.radius);
          g.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
          g.addColorStop(0.45, 'rgba(249, 115, 22, 0.5)');
          g.addColorStop(1, 'rgba(153, 27, 27, 0.18)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  private renderCasings(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#facc15';
    for (const c of this.casings) {
      ctx.fillRect(Math.round(c.x), Math.round(c.y), 3, 2);
    }
  }

  private renderAfterImages(ctx: CanvasRenderingContext2D) {
    const hero = computePlayerStats(this.meta).hero;
    const ghostTint =
      hero.id === 'al_bhed_tinker'
        ? 'rgba(74, 222, 128, 0.62)'
        : hero.id === 'blitz_striker' && this.player.hasteTimer > 0
          ? 'rgba(250, 204, 21, 0.62)'
          : 'rgba(125, 220, 255, 0.58)';
    for (const a of this.afterImages) {
      const alpha = (a.life / a.maxLife) * 0.56;
      renderArticulatedKnight(ctx, a.pose, {
        alpha,
        tintColor: ghostTint,
      });
    }
  }

  private renderDashWakes(ctx: CanvasRenderingContext2D) {
    if (this.dashWakes.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (let i = 0; i < this.dashWakes.length; i++) {
      const w = this.dashWakes[i];
      const t = Math.max(0, w.life / w.maxLife);
      const ang = Math.atan2(w.y2 - w.y1, w.x2 - w.x1);
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);

      // Wide neon cyan outer slash wake
      ctx.globalAlpha = t * 0.42;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 10 * t + 2;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      // Secondary jagged energy strands fanning behind boots (Screenshot 2!)
      ctx.globalAlpha = t * 0.72;
      ctx.lineWidth = 3.2 * t + 1;
      for (const offset of [-5, 4]) {
        const s = offset * (1.2 - t * 0.5);
        ctx.beginPath();
        ctx.moveTo(w.x1 + perpX * s, w.y1 + perpY * s);
        ctx.lineTo(w.x2 + perpX * s * 0.4, w.y2 + perpY * s * 0.4);
        ctx.stroke();
      }

      // Blazing white inner streak core
      ctx.globalAlpha = t * 0.95;
      ctx.strokeStyle = '#ecfeff';
      ctx.lineWidth = 3.4 * t;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderPet(ctx: CanvasRenderingContext2D) {
    const stride = Math.abs(Math.sin(this.pet.walkPhase)) * this.pet.moveBlend;
    this.drawSoftShadow(ctx, this.pet.x, this.pet.y + 9.5, 9.5 + stride * 2.2, 4.2, 0.48);
    renderArticulatedCat(ctx, {
      x: this.pet.x,
      y: this.pet.y,
      facing: this.pet.facing,
      walkPhase: this.pet.walkPhase,
      moveBlend: this.pet.moveBlend,
      pounceTimer: this.pet.pounceTimer,
      worldTime: this.worldTime,
    });
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const strideSpread = Math.abs(Math.sin(p.walkPhase)) * p.moveBlend;

    // Grounded soft multi-layer contact shadow that subtly adapts to chibi foot stride width
    this.drawSoftShadow(ctx, p.x, p.y + 14, 11.8 + strideSpread * 2.4, 5.4, 0.58);

    // Subtle glowing floor shimmer when dashing
    if (p.dashTimer > 0) {
      const g = ctx.createRadialGradient(p.x, p.y + 12, 2, p.x, p.y + 12, 22);
      g.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
      g.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y + 12, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.iFrames > 0 && Math.floor(this.worldTime * 22) % 2 === 0 && p.dashTimer <= 0) {
      return;
    }

    renderArticulatedKnight(ctx, this.getPlayerPose());
  }

  private renderAutoAimReticle(ctx: CanvasRenderingContext2D) {
    if (!this.lockedTarget) return;
    const { x, y, radius } = this.lockedTarget;
    const r = radius + 6 + Math.sin(this.worldTime * 10) * 1.5;
    const len = 5;
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - r, y - r + len);
    ctx.lineTo(x - r, y - r);
    ctx.lineTo(x - r + len, y - r);
    ctx.moveTo(x + r - len, y - r);
    ctx.lineTo(x + r, y - r);
    ctx.lineTo(x + r, y - r + len);
    ctx.moveTo(x - r, y + r - len);
    ctx.lineTo(x - r, y + r);
    ctx.lineTo(x - r + len, y + r);
    ctx.moveTo(x + r - len, y + r);
    ctx.lineTo(x + r, y + r);
    ctx.lineTo(x + r, y + r - len);
    ctx.stroke();
    ctx.restore();
  }

  private renderEnemies(ctx: CanvasRenderingContext2D) {
    const sorted = [...this.enemies].sort((a, b) => a.y - b.y);
    for (const e of sorted) {
      if (e.state === 'spawning') {
        const prog = 1 - Math.max(0, e.stateTimer) / (e.isBoss ? 1.65 : 0.65);
        const col = e.isBoss ? this.floor.biome.accent : '#c084fc';
        const r = e.radius * (1.55 - prog * 0.48);
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.strokeStyle = col;
        ctx.lineWidth = e.isBoss ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        // Rotating Inner Summoning Rune Ring
        ctx.rotate(this.worldTime * 5.5);
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = e.isBoss ? 'rgba(56, 189, 248, 0.24)' : 'rgba(192, 132, 252, 0.26)';
        ctx.beginPath();
        ctx.arc(0, 0, r * prog, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if ((e.type === 'goblin_sniper' || e.behaviorId === 'sniper_line') && e.state === 'windup') {
        ctx.save();
        ctx.strokeStyle = e.stateTimer < 0.25 ? '#fef08a' : 'rgba(239, 68, 68, 0.8)';
        ctx.lineWidth = e.stateTimer < 0.25 ? 2.2 : 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.aimAngle) * 280, e.y + Math.sin(e.aimAngle) * 280);
        ctx.stroke();
        ctx.restore();
      }

      // Grounded soft multi-layered contact shadow adapting dynamically to stride
      const stride = Math.abs(Math.sin(e.walkPhase ?? e.animTime)) * (e.moveBlend ?? 0.5);
      this.drawSoftShadow(
        ctx,
        e.x,
        e.y + (e.isBoss ? 29 : 13.5),
        (e.isBoss ? e.radius * 1.28 : e.radius * 1.15) + stride * (e.isBoss ? 3.5 : 1.8),
        e.isBoss ? e.radius * 0.48 : e.radius * 0.45,
        e.isBoss ? 0.68 : 0.56
      );

      // Dramatic glowing enrage floor aura (replaces flat red stroke!)
      if (e.isBoss && e.enraged) {
        const pulse = 0.72 + Math.sin(this.worldTime * 8) * 0.28;
        const aura = ctx.createRadialGradient(e.x, e.y + 8, 6, e.x, e.y + 8, e.radius * 2.0);
        aura.addColorStop(0, `rgba(239, 68, 68, ${0.46 * pulse})`);
        aura.addColorStop(0.55, `rgba(249, 115, 22, ${0.24 * pulse})`);
        aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(e.x, e.y + 8, e.radius * 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Windup arcane ground warning ring on heavy casters & bosses
      if (e.state === 'windup' && (e.isBoss || e.type === 'frost_mage' || e.type === 'cursed_turret')) {
        const ringCol =
          e.type === 'frost_mage' || e.type === 'boss_archlich'
            ? 'rgba(56, 189, 248, 0.65)'
            : e.type === 'cursed_turret'
              ? 'rgba(192, 132, 252, 0.65)'
              : 'rgba(251, 146, 60, 0.72)';
        ctx.save();
        ctx.strokeStyle = ringCol;
        ctx.lineWidth = e.isBoss ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + (e.isBoss ? 26 : 12), e.radius * 1.35, e.radius * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // V1-Playtest-Fix: Boss 地面层 — 攻击预警圈/路径线 + 旋转符文法阵
      // + 双层脉冲光环 + 冲锋残影拖尾（画在实体之下，先于本体渲染）。
      if (e.entityClass === 'boss') {
        const catEntryGround = this.bossCatalogByKey.get(e.id);
        const accentGround = catEntryGround?.accentColor ?? this.floor.biome.accent;
        const fxGround = this.bossFx.get(e.id);
        if (fxGround?.telegraph) drawBossTelegraph(ctx, e, fxGround.telegraph);
        drawBossRuneCircle(ctx, e, this.worldTime, accentGround, fxGround?.pulse ?? 0);
        drawBossChargeTrail(ctx, fxGround?.trail ?? [], accentGround);
      }

      // Render Multi-Joint Articulated Enemy or Boss Rig! (E2 elites draw scaled + back cape)
      if (e.entityClass === 'elite') drawEliteBackCape(ctx, e, this.worldTime);
      // V1-Playtest-Fix: entityClass 'boss' 强制走 Boss 缩放专属渲染分支。
      if (
        (e.entityClass === 'elite' || e.entityClass === 'boss') &&
        e.scaleMult &&
        e.scaleMult !== 1
      ) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.scale(e.scaleMult, e.scaleMult);
        ctx.translate(-e.x, -e.y);
        renderArticulatedEnemy(ctx, e, this.worldTime);
        ctx.restore();
      } else {
        renderArticulatedEnemy(ctx, e, this.worldTime);
      }

      // E2 entity classes: elite rune ring + sprite part overlays + affix VFX + npc bubble
      if (e.entityClass === 'elite') {
        drawEliteRuneRing(ctx, e, this.worldTime);
        drawEliteTraitsAndVfx(ctx, e, this.worldTime);
      }
      if (e.entityClass === 'npc') drawNpcBubble(ctx, e, this.worldTime);

      // V1-Playtest-Fix: Boss 专属视觉层 — 发光轮廓 + 王冠名牌 + 台词气泡
      if (e.entityClass === 'boss') {
        const catEntry = this.bossCatalogByKey.get(e.id);
        const accent = catEntry?.accentColor ?? this.floor.biome.accent;
        drawBossGlowOutline(ctx, e, accent, Math.min(1, e.hitFlash * 3));
        drawBossCrownPlate(
          ctx,
          e,
          bossDisplayText(catEntry?.key, getLanguage() === 'zh' ? 'zh' : 'en', e.name),
        );
        const fxEntry = this.bossFx.get(e.id);
        const quote = fxEntry?.quote;
        if (quote && this.worldTime < quote.until) {
          // 阶段台词气泡（转阶段后短暂展示）
          const bx = e.x;
          const by = e.y - e.radius * (e.scaleMult ?? 1) * 1.5 - 44;
          ctx.save();
          ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'center';
          const w = ctx.measureText(quote.text).width + 14;
          ctx.fillStyle = 'rgba(9, 10, 15, 0.82)';
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx - w / 2, by - 14, w, 20, 4);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(bx - 4, by + 6);
          ctx.lineTo(bx, by + 12);
          ctx.lineTo(bx + 4, by + 6);
          ctx.closePath();
          ctx.fillStyle = 'rgba(9, 10, 15, 0.82)';
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.fillText(quote.text, bx, by);
          ctx.restore();
        }
      }

      const topOffset = e.isBoss ? Math.round(44 * (e.scaleMult ?? 1)) : 21;

      if (e.state === 'windup') {
        ctx.font = 'bold 10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090a0f';
        ctx.fillText('!', e.x + 1, e.y - topOffset - 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillText('!', e.x, e.y - topOffset - 6);
      }

      if (e.entityClass === 'elite') {
        // E2 elite: gold-framed bar + ★ nameplate (docs v2.2)
        drawEliteHpBar(ctx, e, 1);
        drawEliteNameplate(ctx, e);
      } else if (!e.isBoss && e.hp < e.maxHp) {
        const bw = 26;
        const bx = e.x - bw / 2;
        const by = e.y - topOffset - 7;
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(bx, by, Math.max(0, (e.hp / e.maxHp) * bw), 3);
      }
    }
  }

  // ==================== REAL-TIME 32-BIT DYNAMIC LIGHTMAP ====================
  private renderDynamicLightmap(
    ctx: CanvasRenderingContext2D,
    cw: number,
    ch: number,
    shakeX: number,
    shakeY: number
  ) {
    const lctx = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    if (lw <= 0 || lh <= 0) return;

    const scaleX = lw / Math.max(1, cw);
    const scaleY = lh / Math.max(1, ch);

    // Biome-specific ambient dungeon shadow tint (Act 01-10 distinct atmospheres!)
    const vol1AmbientByAct: Record<number, string> = {
      1: 'rgb(88, 102, 128)',
      2: 'rgb(112, 102, 92)',
      3: 'rgb(98, 118, 106)',
      4: 'rgb(122, 86, 72)',
      5: 'rgb(138, 138, 148)',
      6: 'rgb(116, 92, 82)',
      7: 'rgb(118, 72, 84)',
      8: 'rgb(92, 112, 132)',
      9: 'rgb(86, 82, 98)',
      10: 'rgb(92, 122, 152)',
    };
    const ambientColor = this.floor.isHub
      ? 'rgb(142, 128, 114)'
      : this.campaignAct && this.campaignAct >= 1 && this.campaignAct <= 10
        ? (vol1AmbientByAct[this.campaignAct] ?? 'rgb(102, 110, 128)')
        : this.floor.biome.id === 'frost'
          ? 'rgb(96, 122, 152)'
          : this.floor.biome.id === 'citadel'
            ? 'rgb(112, 88, 94)'
            : 'rgb(102, 110, 128)';

    lctx.save();
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = ambientColor;
    lctx.fillRect(0, 0, lw, lh);

    // Align lightmap transform with world camera
    const activeZoom = this.getActiveZoom();
    lctx.scale(scaleX, scaleY);
    lctx.translate(Math.round(cw / 2 + shakeX), Math.round(ch / 2 + shakeY));
    lctx.scale(activeZoom, activeZoom);
    lctx.translate(-Math.round(this.camX), -Math.round(this.camY));
    lctx.globalCompositeOperation = 'lighter';

    const stampLight = (x: number, y: number, radius: number, innerRgb: string, midRgb: string) => {
      const g = lctx.createRadialGradient(x, y, radius * 0.06, x, y, radius);
      g.addColorStop(0, innerRgb);
      g.addColorStop(0.45, midRgb);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, radius, 0, Math.PI * 2);
      lctx.fill();
    };

    const flicker = Math.sin(this.worldTime * 11) * 5 + Math.cos(this.worldTime * 19) * 3;
    const torchInner =
      this.floor.biome.id === 'frost' && !this.floor.isHub
        ? 'rgba(130, 225, 255, 0.92)'
        : this.floor.biome.id === 'citadel' && !this.floor.isHub
          ? 'rgba(255, 155, 90, 0.95)'
          : 'rgba(255, 195, 105, 0.95)';
    const torchMid =
      this.floor.biome.id === 'frost' && !this.floor.isHub
        ? 'rgba(56, 189, 248, 0.36)'
        : this.floor.biome.id === 'citadel' && !this.floor.isHub
          ? 'rgba(249, 115, 22, 0.36)'
          : 'rgba(245, 158, 11, 0.36)';

    // 1. Wall Torches
    for (const room of this.floor.rooms) {
      for (const torch of room.torches) {
        stampLight(torch.x, torch.y - 4, 148 + flicker, torchInner, torchMid);
      }
    }

    // 2. Hero Lantern Visibility Light
    stampLight(this.player.x, this.player.y, 132, 'rgba(215, 225, 240, 0.72)', 'rgba(120, 140, 170, 0.25)');

    // 2.5 V1-Live-Stage 演剧追光：舞台激活时焦点演员头顶一盏柔和剧场追光
    //（暗房登场/画外音机位也能读清演员；只加演出光，不动任何游戏数值）
    if (this.stageBeat?.active && this.isStageOnlyPaused() && this.stageFocusPt) {
      stampLight(this.stageFocusPt.x, this.stageFocusPt.y - 6, 210 + flicker * 0.6, 'rgba(255, 214, 140, 0.52)', 'rgba(245, 158, 11, 0.17)');
    }

    // 3. Glowing World Props (Forge, Portal, Anvil, Frost Pillars, Ice Crystals, Lava Braziers, Mystic Merchant Lantern)
    for (const p of this.floor.props) {
      if (p.type === 'forge' || p.type === 'lava_brazier') {
        stampLight(p.x, p.y - 4, 142 + flicker, 'rgba(255, 165, 75, 0.95)', 'rgba(234, 88, 12, 0.36)');
      } else if (p.type === 'anvil' && this.floor.isHub) {
        stampLight(p.x, p.y - 4, 118 + flicker * 0.7, 'rgba(255, 215, 110, 0.82)', 'rgba(245, 158, 11, 0.32)');
      } else if (p.type === 'portal_hub') {
        stampLight(p.x, p.y + 14, 185 + flicker * 0.9, 'rgba(135, 232, 255, 0.98)', 'rgba(14, 165, 233, 0.44)');
      } else if (p.type === 'portal_hidden') {
        stampLight(p.x, p.y, 132 + flicker * 0.7, 'rgba(241, 245, 249, 0.9)', 'rgba(148, 197, 235, 0.4)');
      } else if (p.type === 'portal_exit') {
        stampLight(p.x, p.y, 148 + flicker * 0.8, 'rgba(125, 225, 255, 0.95)', 'rgba(14, 165, 233, 0.38)');
      } else if (p.type === 'pillar' && this.floor.biome.id === 'frost' && !this.floor.isHub) {
        stampLight(p.x + 6, p.y + 18, 116 + flicker * 0.6, 'rgba(115, 232, 255, 0.92)', 'rgba(34, 211, 238, 0.34)');
      } else if (p.type === 'ice_crystal') {
        stampLight(p.x, p.y, 96, 'rgba(125, 225, 255, 0.78)', 'rgba(56, 189, 248, 0.26)');
      } else if (p.type === 'merchant_npc') {
        stampLight(p.x, p.y - 14, 118 + flicker * 0.6, 'rgba(230, 185, 255, 0.85)', 'rgba(168, 85, 247, 0.32)');
      }
    }

    // 4. Dynamic Combat Flash Lighting (Muzzle Flashes, Impact Bursts, Projectiles, Elemental NPCs & Bosses)
    for (const m of this.muzzleFlashes) {
      stampLight(m.x, m.y, 118, 'rgba(255, 220, 120, 0.95)', 'rgba(255, 140, 40, 0.42)');
    }
    for (const f of this.impactFlashes) {
      stampLight(f.x, f.y, 72, 'rgba(255, 210, 110, 0.88)', 'rgba(249, 115, 22, 0.32)');
    }
    for (const pr of this.projectiles) {
      const r = pr.fromPlayer ? 46 : 56;
      stampLight(
        pr.x,
        pr.y,
        r,
        pr.kind === 'cryo' || pr.kind === 'enemy_ice_scythe'
          ? 'rgba(125, 235, 255, 0.86)'
          : 'rgba(255, 190, 85, 0.75)',
        pr.kind === 'cryo' || pr.kind === 'enemy_ice_scythe'
          ? 'rgba(14, 165, 233, 0.28)'
          : 'rgba(255, 120, 30, 0.22)'
      );
    }
    for (const e of this.enemies) {
      if (e.state === 'spawning') continue;
      if (e.isBoss) {
        const isLich = e.type === 'boss_archlich';
        const bCol = isLich
          ? 'rgba(115, 238, 255, 0.95)'
          : e.enraged
            ? 'rgba(255, 100, 80, 0.88)'
            : 'rgba(255, 165, 85, 0.68)';
        stampLight(
          e.x,
          e.y,
          isLich ? 198 : 145,
          bCol,
          isLich ? 'rgba(34, 211, 238, 0.36)' : 'rgba(180, 80, 40, 0.24)'
        );
      } else if (e.type === 'flame_imp') {
        stampLight(e.x, e.y - 4, 72, 'rgba(255, 160, 70, 0.65)', 'rgba(234, 88, 12, 0.22)');
      } else if (e.type === 'frost_mage') {
        stampLight(e.x, e.y - 4, 74, 'rgba(110, 220, 255, 0.65)', 'rgba(14, 165, 233, 0.22)');
      } else if (e.type === 'cursed_turret') {
        stampLight(e.x, e.y - 6, 78, 'rgba(210, 140, 255, 0.72)', 'rgba(147, 51, 234, 0.24)');
      } else if (e.type === 'slime_bomber') {
        stampLight(e.x, e.y, 56, 'rgba(255, 100, 90, 0.55)', 'rgba(74, 222, 128, 0.2)');
      }
    }

    lctx.restore();

    // Composite Lightmap via Multiply over the rendered world
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.lightCanvas, 0, 0, cw, ch);
    ctx.restore();
  }

  private renderEmissiveBloom(ctx: CanvasRenderingContext2D) {
    const flicker = Math.sin(this.worldTime * 12) * 2.5 + Math.cos(this.worldTime * 21) * 1.5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Torch Flame Additive Glow
    for (const room of this.floor.rooms) {
      for (const torch of room.torches) {
        const inner =
          this.floor.biome.id === 'frost' && !this.floor.isHub
            ? 'rgba(125, 230, 255, 0.34)'
            : 'rgba(255, 185, 70, 0.34)';
        const g = ctx.createRadialGradient(torch.x, torch.y - 10, 2, torch.x, torch.y - 10, 34 + flicker);
        g.addColorStop(0, inner);
        g.addColorStop(0.5, 'rgba(255, 120, 20, 0.12)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(torch.x, torch.y - 10, 34 + flicker, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Glowing Forge, Portals & Crystals Additive Halo
    for (const p of this.floor.props) {
      if (p.type === 'portal_hub' || p.type === 'portal_exit') {
        const pulse = 0.82 + Math.sin(this.worldTime * 4) * 0.18;
        const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 48);
        g.addColorStop(0, `rgba(125, 225, 255, ${0.36 * pulse})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 48, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'forge' || p.type === 'lava_brazier') {
        const g = ctx.createRadialGradient(p.x, p.y - 2, 4, p.x, p.y - 2, 42 + flicker);
        g.addColorStop(0, 'rgba(255, 145, 45, 0.32)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 2, 42 + flicker, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'ice_crystal') {
        const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 32);
        g.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 32, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'pillar' && !this.floor.isHub && this.floor.biome.id === 'frost') {
        // Additive cyan frost-candle halo around Frost Crypt pillar bases (Screenshot 2!)
        const g = ctx.createRadialGradient(p.x, p.y + p.h / 2, 2, p.x, p.y + p.h / 2, 42);
        g.addColorStop(0, 'rgba(103, 232, 249, 0.36)');
        g.addColorStop(0.5, 'rgba(56, 189, 248, 0.16)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y + p.h / 2, 42, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'anvil' && this.floor.isHub) {
        const g = ctx.createRadialGradient(p.x, p.y - 6, 3, p.x, p.y - 6, 34 + flicker * 0.6);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
        g.addColorStop(0.6, 'rgba(245, 158, 11, 0.12)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 6, 34 + flicker * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cryo Archlich Subtle Frost Aura + Glowing Casting Hand Orb (NO static tentacles — spirals come from real emitted projectiles!)
    for (const e of this.enemies) {
      if (e.type !== 'boss_archlich' || e.state === 'spawning') continue;
      const casting = e.state === 'windup' || e.state === 'attack';
      const intensity = casting ? 1.0 : e.enraged ? 0.8 : 0.6;

      // Soft ambient icy aura behind Archlich
      const coreGlow = ctx.createRadialGradient(e.x, e.y - 4, 6, e.x, e.y - 4, 64);
      coreGlow.addColorStop(0, `rgba(165, 243, 252, ${(0.28 * intensity).toFixed(2)})`);
      coreGlow.addColorStop(0.55, `rgba(34, 211, 238, ${(0.12 * intensity).toFixed(2)})`);
      coreGlow.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 4, 64, 0, Math.PI * 2);
      ctx.fill();

      // Swirling frost spell orb hovering above his raised left hand
      const orbX = e.x + 17;
      const orbY = e.y - 7 + Math.sin(this.worldTime * 6) * 2;
      const orbR = casting ? 18 : 13;
      const orbGlow = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, orbR);
      orbGlow.addColorStop(0, 'rgba(240, 253, 255, 0.92)');
      orbGlow.addColorStop(0.45, 'rgba(34, 211, 238, 0.55)');
      orbGlow.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = orbGlow;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.fill();

      // Radiating spell pulse ring only while actively channeling spiral barrage
      if (casting) {
        const pulse = (this.worldTime * 3.4) % 1;
        ctx.strokeStyle = `rgba(103, 232, 249, ${(0.55 * (1 - pulse)).toFixed(2)})`;
        ctx.lineWidth = 2.5 * (1 - pulse * 0.5);
        ctx.beginPath();
        ctx.arc(e.x, e.y - 4, 20 + pulse * 64, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private renderSlashArcs(ctx: CanvasRenderingContext2D) {
    for (const s of this.slashArcs) {
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * 0.8, s.angle - 1.1, s.angle + 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * 0.88, s.angle - 0.92, s.angle + 0.92);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderMuzzleFlashes(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.muzzleFlashes) {
      const t = m.life / m.maxLife;
      const rad = m.size * (1.1 + (1 - t) * 0.45);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);

      // Warm radial flash bloom
      const g = ctx.createRadialGradient(4, 0, 1, 4, 0, rad * 2.1);
      g.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
      g.addColorStop(0.4, 'rgba(255, 160, 40, 0.6)');
      g.addColorStop(1, 'rgba(255, 100, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(4, 0, rad * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Jagged 7-spike directional starburst cone!
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(rad * 2.2, 0);
      ctx.lineTo(rad * 0.7, -rad * 0.42);
      ctx.lineTo(rad * 1.2, -rad * 0.95);
      ctx.lineTo(rad * 0.2, -rad * 0.38);
      ctx.lineTo(-rad * 0.3, -rad * 0.65);
      ctx.lineTo(0, 0);
      ctx.lineTo(-rad * 0.3, rad * 0.65);
      ctx.lineTo(rad * 0.2, rad * 0.38);
      ctx.lineTo(rad * 1.2, rad * 0.95);
      ctx.lineTo(rad * 0.7, rad * 0.42);
      ctx.closePath();
      ctx.fill();

      // Hot white inner star core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(rad * 1.35, 0);
      ctx.lineTo(rad * 0.35, -rad * 0.35);
      ctx.lineTo(-rad * 0.1, 0);
      ctx.lineTo(rad * 0.35, rad * 0.35);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  private renderImpactFlashes(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of this.impactFlashes) {
      const t = f.life / f.maxLife;
      const r = f.size * (0.65 + (1 - t) * 0.75);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = t;

      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.35);
      g.addColorStop(0, 'rgba(255, 255, 230, 0.95)');
      g.addColorStop(0.45, f.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 4-point pixel impact star
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const d = i % 2 === 0 ? r : r * 0.28;
        if (i === 0) ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
        else ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private renderShockwaves(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.shockwaves) {
      const prog = 1 - s.life / s.maxLife;
      const r = Math.max(2, s.maxRadius * prog);
      ctx.globalAlpha = (1 - prog) * 0.85;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1, s.lineWidth * (1 - prog * 0.5));
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderLasers(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of this.lasers) {
      const alpha = l.life / l.maxLife;
      ctx.globalAlpha = alpha * 0.45;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = l.width * alpha * 2.2 + 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.lineWidth = l.width * alpha + 2;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, l.width * 0.45 * alpha);
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    for (const p of this.projectiles) {
      const ang = Math.atan2(p.vy, p.vx);

      if (!p.fromPlayer && p.visualStyle) {
        renderVol1Projectile(ctx, p, p.visualStyle, ang, this.worldTime);
        continue;
      }

      if (p.kind === 'enemy_ice_scythe') {
        // Real Curved Spiral Motion Ribbon Trail along projectile flight history (README Screenshot 2!)
        if (p.trail && p.trail.length >= 2) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          for (let i = 1; i < p.trail.length; i++) {
            const frac = i / p.trail.length;
            const prev = p.trail[i - 1];
            const curr = p.trail[i];
            // Outer glowing cyan ribbon
            ctx.strokeStyle = `rgba(34, 211, 238, ${(frac * 0.58).toFixed(2)})`;
            ctx.lineWidth = 1.2 + frac * 5.2;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(curr.x, curr.y);
            ctx.stroke();
            // Bright icy white inner streak
            ctx.strokeStyle = `rgba(224, 252, 255, ${(frac * 0.72).toFixed(2)})`;
            ctx.lineWidth = 0.6 + frac * 1.9;
            ctx.stroke();
          }
          // Connect final trail node cleanly into current blade position
          const last = p.trail[p.trail.length - 1];
          ctx.strokeStyle = 'rgba(165, 243, 252, 0.78)';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.restore();
        }

        // Blazing Crescent Ice-Blade Projectile with Swirling Cyan Aura
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);

        // Additive radial cyan bloom
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
        g.addColorStop(0, 'rgba(165, 243, 252, 0.72)');
        g.addColorStop(0.55, 'rgba(34, 211, 238, 0.34)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();

        // Sharp curved icy crescent shard silhouette
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.quadraticCurveTo(2, -9, -10, -7);
        ctx.quadraticCurveTo(-2, -1.5, -10, 7);
        ctx.quadraticCurveTo(2, 9, 13, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.quadraticCurveTo(2, -6.5, -7, -4.5);
        ctx.quadraticCurveTo(-1, -1, -7, 4.5);
        ctx.quadraticCurveTo(2, 6.5, 11, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ecfeff';
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.quadraticCurveTo(3, -3, -3.5, -2);
        ctx.quadraticCurveTo(1, 0, -3.5, 2);
        ctx.quadraticCurveTo(3, 3, 9, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (p.fromPlayer) {
        // High-impact 32-bit elongated glowing tracer bolt with tapered fiery comet tail!
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        const tailLen = p.kind === 'cryo' || p.kind === 'poison' ? 24 : p.kind === 'rocket' ? 26 : 19;
        const bodyLen = p.kind === 'cryo' || p.kind === 'poison' ? 13 : p.kind === 'rocket' ? 12 : 9;
        const h = p.kind === 'rocket' ? 6 : 4.2;

        // Tapered glowing motion trail
        const trailGrad = ctx.createLinearGradient(-tailLen, 0, bodyLen * 0.5, 0);
        trailGrad.addColorStop(0, 'rgba(255, 160, 40, 0)');
        trailGrad.addColorStop(0.55, `${p.color}88`);
        trailGrad.addColorStop(1, p.coreColor);
        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.moveTo(bodyLen * 0.5, -h * 0.5);
        ctx.lineTo(-tailLen, 0);
        ctx.lineTo(bodyLen * 0.5, h * 0.5);
        ctx.closePath();
        ctx.fill();

        // Outer halo
        const halo = ctx.createRadialGradient(1, 0, 1, 1, 0, h * 2.4);
        halo.addColorStop(0, `${p.color}99`);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(1, 0, h * 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Crisp glowing bolt head
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(1, 0, bodyLen * 0.52, h * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(2, 0, bodyLen * 0.34, h * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      // Enemy 32-bit glowing energy orb with motion streak & bloom halo (no flat vector circles!)
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);

      // Soft energy tail
      const tailG = ctx.createLinearGradient(-p.radius * 3.2, 0, 0, 0);
      tailG.addColorStop(0, 'rgba(0, 0, 0, 0)');
      tailG.addColorStop(1, `${p.color}88`);
      ctx.fillStyle = tailG;
      ctx.beginPath();
      ctx.moveTo(0, -p.radius * 0.72);
      ctx.lineTo(-p.radius * 3.2, 0);
      ctx.lineTo(0, p.radius * 0.72);
      ctx.closePath();
      ctx.fill();

      // Radiant bloom aura
      const aura = ctx.createRadialGradient(0, 0, p.radius * 0.25, 0, 0, p.radius * 2.15);
      aura.addColorStop(0, p.coreColor);
      aura.addColorStop(0.42, p.color);
      aura.addColorStop(0.75, `${p.color}55`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2.15, 0, Math.PI * 2);
      ctx.fill();

      // Crisp bright orb core with dark contrast rim for readability in bullet-hell
      ctx.fillStyle = 'rgba(12, 10, 16, 0.75)';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0.8, -0.5, Math.max(1.8, p.radius * 0.52), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    ctx.save();
    for (const p of this.particles) {
      const alpha = p.fade ? Math.max(0, p.life / p.maxLife) : 1;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    }
    ctx.restore();
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D) {
    ctx.textAlign = 'center';
    for (const t of this.floatingTexts) {
      const age = 1 - t.life / t.maxLife;
      const pop = age < 0.16 ? 1 + (1 - age / 0.16) * 0.35 : 1;
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.5);
      const px = Math.round(t.x);
      const py = Math.round(t.y);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${Math.round(10 * t.scale * pop)}px "Press Start 2P", monospace`;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#090a0f';
      ctx.strokeText(t.text, px, py);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, px, py);
      ctx.restore();
    }
  }

  private renderVignette(ctx: CanvasRenderingContext2D, cw: number, ch: number) {
    const outerR = Math.hypot(cw, ch) * 0.56;
    const g = ctx.createRadialGradient(cw / 2, ch / 2, outerR * 0.52, cw / 2, ch / 2, outerR);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.75, 'rgba(4, 6, 12, 0.22)');
    g.addColorStop(1, 'rgba(2, 4, 10, 0.58)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
  }

  private renderCrosshair(ctx: CanvasRenderingContext2D) {
    const x = Math.round(this.mouseScreenX);
    const y = Math.round(this.mouseScreenY);
    const col = this.meta.autoAim ? '#38bdf8' : '#fde047';
    ctx.save();
    ctx.fillStyle = '#090a0f';
    ctx.fillRect(x - 10, y - 2, 7, 4);
    ctx.fillRect(x + 3, y - 2, 7, 4);
    ctx.fillRect(x - 2, y - 10, 4, 7);
    ctx.fillRect(x - 2, y + 3, 4, 7);

    ctx.fillStyle = col;
    ctx.fillRect(x - 9, y - 1, 5, 2);
    ctx.fillRect(x + 4, y - 1, 5, 2);
    ctx.fillRect(x - 1, y - 9, 2, 5);
    ctx.fillRect(x - 1, y + 4, 2, 5);
    ctx.fillRect(x - 1, y - 1, 2, 2);
    ctx.restore();
  }

  // ==================== HUD SNAPSHOT ====================
  private emitHud() {
    const currentRoom = this.getRoomContaining(this.player.x, this.player.y);

    const minimap: MinimapRoom[] = this.floor.isHub
      ? []
      : this.floor.rooms
          .filter((r) => r.discovered)
          .map((r) => ({
            id: r.id,
            gx: r.gx,
            gy: r.gy,
            type: r.type,
            discovered: r.discovered,
            visited: r.visited,
            cleared: r.cleared,
            // V1-Exploration-Loop: 精英房星标（仅第一卷战役房；卷二/三地图不受影响）。
            elite:
              this.campaignAct !== null &&
              this.campaignAct >= 1 &&
              this.campaignAct <= 10 &&
              this.campaignEliteRooms.has(r.id),
            current: currentRoom?.id === r.id,
            connections: r.connections
              .map((cid) => this.floor.rooms.find((rm) => rm.id === cid))
              .filter((rm): rm is RoomDef => Boolean(rm && rm.discovered))
              .map((rm) => ({ gx: rm.gx, gy: rm.gy })),
          }));

    let groundWeapon: GroundWeaponInspect | null = null;
    let interactPrompt: InteractPrompt | null = null;

    const nearPickup = this.findNearestInteractPickup();
    if (nearPickup) {
      if ((nearPickup.type === 'weapon' || nearPickup.type === 'shop_weapon') && nearPickup.weaponId) {
        const w = WEAPON_MAP[nearPickup.weaponId];
        if (w) {
          groundWeapon = {
            weapon: w,
            price: nearPickup.price,
            canAfford: !nearPickup.price || this.runCoins >= nearPickup.price,
          };
          const wLoc = tWeapon(w);
          interactPrompt = {
            label: nearPickup.price
              ? tf('prompt.buy', { name: wLoc.name })
              : tf('prompt.equip', { name: wLoc.name }),
            price: nearPickup.price,
            canAfford: !nearPickup.price || this.runCoins >= nearPickup.price,
          };
        }
      } else if (nearPickup.type === 'shop_heal') {
        interactPrompt = {
          label: tf('prompt.buyHeal', { val: nearPickup.value }),
          price: nearPickup.price,
          canAfford: !nearPickup.price || this.runCoins >= nearPickup.price,
        };
      } else if (nearPickup.type === 'shop_energy') {
        interactPrompt = {
          label: tf('prompt.buyEnergy', { val: nearPickup.value }),
          price: nearPickup.price,
          canAfford: !nearPickup.price || this.runCoins >= nearPickup.price,
        };
      }
    } else {
      const nearProp = this.findNearestInteractProp();
      if (nearProp && nearProp.label) {
        interactPrompt = {
          label: tPropLabel(nearProp.label),
        };
      }
    }

    const activeBoss = this.enemies.find((e) => e.isBoss);
    const bossLoc = activeBoss ? tBossByName(activeBoss.name) : null;
    // V3-A: 顶部位 Boss 血条名本地化——先查 5 语剧情 Boss 表，未命中再按
    // catalogKey 取 zh/en 双语显示名（中文模式不再恒显英文 THE PALE MARE）。
    const bossDisplayNameStr = activeBoss
      ? bossLoc && bossLoc.name !== activeBoss.name
        ? bossLoc.name
        : bossDisplayText(
            activeBoss.catalogKey,
            getLanguage() === 'zh' ? 'zh' : 'en',
            activeBoss.name,
          )
      : '';
    // V1-Boss-And-Build-Polish: 当前阶段副标题 + 阶段阈值——**仅卷一**
    // （catalog volume 'catacombs'）Boss 填充；卷二/三 Boss HUD 维持原样。
    let bossPhaseExtra: { phaseLabel?: string; phaseThresholds?: number[] } = {};
    if (activeBoss?.catalogKey) {
      const phaseCat = bossEntry(activeBoss.catalogKey);
      if (phaseCat && phaseCat.volume === 'catacombs') {
        const phaseInfo = bossPhaseHudInfo(
          activeBoss.catalogKey,
          activeBoss.hp / Math.max(1, activeBoss.maxHp),
          getLanguage() === 'zh' ? 'zh' : 'en',
        );
        if (phaseInfo) {
          bossPhaseExtra = { phaseLabel: phaseInfo.phaseLabel, phaseThresholds: phaseInfo.thresholds };
        }
      }
    }
    const bossHud: BossHudInfo | null = activeBoss
      ? {
          name: bossDisplayNameStr,
          subtitle: bossLoc && bossLoc.subtitle ? bossLoc.subtitle : this.floor.bossSubtitle || '',
          hp: Math.max(0, activeBoss.hp),
          maxHp: activeBoss.maxHp,
          enraged: activeBoss.enraged,
          // E2: catalog boss phase tick marks (BossHud bar lines)
          ...(activeBoss.catalogKey && this.bossCatalogByKey.has(activeBoss.id)
            ? { phaseMarks: bossPhaseTicks(this.bossCatalogByKey.get(activeBoss.id)!) }
            : {}),
          ...bossPhaseExtra,
        }
      : null;

    const roomStatus: 'SAFE' | 'DANGER' | 'BOSS' = activeBoss
      ? 'BOSS'
      : currentRoom?.active
        ? 'DANGER'
        : 'SAFE';

    const clearedRooms = this.floor.rooms.filter((r) => r.cleared).length;
    const stats = this.runStats();
    const hero = stats.hero;
    const heroLoc = tHero(hero);
    // V1-D: HUD 技能槽随所选分支（圣所英雄台二选一）。
    const branchSkill = resolveHeroSkill(hero.id, this.meta.heroSkillChoice?.[hero.id]);
    const branchLang = getLanguage() === 'zh' ? 'zh' : 'en';

    // Compact active trait & upgrade micro-icons beneath the top-left bronze vitals panel (Screenshot 2!)
    const activeBuffs: HudSnapshot['activeBuffs'] = [
      // V1-C: 消耗品附魔油先上 buff 条（倒计时徽标）——在局内使用时 HUD
      // 即时刷新，玩家能一直看到剩余秒数。
      ...(this.frostOilTimer > 0
        ? [{
            id: 'frost_oil',
            label: getLanguage() === 'zh'
              ? `寒霜附魔 ${Math.ceil(this.frostOilTimer)}s`
              : `Frost coat ${Math.ceil(this.frostOilTimer)}s`,
            color: '#38bdf8',
            icon: 'frost' as const,
            seconds: Math.ceil(this.frostOilTimer),
          }]
        : []),
      ...(this.ashOilTimer > 0
        ? [{
            id: 'ash_oil',
            label: getLanguage() === 'zh'
              ? `灰烬附魔 ${Math.ceil(this.ashOilTimer)}s`
              : `Ash coat ${Math.ceil(this.ashOilTimer)}s`,
            color: '#f97316',
            icon: 'ash' as const,
            seconds: Math.ceil(this.ashOilTimer),
          }]
        : []),
      {
        id: 'offense',
        label: tf('buff.offense', { trait: heroLoc.traitName, pct: Math.round((stats.damageMult - 1) * 100) }),
        color: '#f97316',
        icon: 'sword',
      },
      {
        id: 'defense',
        label: tf('buff.defense', { max: this.player.maxShield }),
        color: '#38bdf8',
        icon: 'shield',
      },
      {
        id: 'fortune',
        label:
          this.player.hasteTimer > 0
            ? t('buff.hasteActive')
            : tf('buff.fortune', { pct: Math.round((stats.dropMult - 1) * 100) }),
        color: this.player.hasteTimer > 0 ? '#22d3ee' : '#facc15',
        icon: this.player.hasteTimer > 0 ? 'bolt' : 'coin',
      },
    ];

    this.callbacks.onHudUpdate({
      mode: this.mode,
      heroId: hero.id,
      heroName: heroLoc.name,
      heroTitle: heroLoc.title,
      heroAccent: hero.accentColor,
      skillName: branchSkill.name[branchLang],
      skillShort: branchSkill.short[branchLang],
      skillActiveRatio: this.player.hasteTimer > 0 ? Math.min(1, this.player.hasteTimer / 3.2) : 0,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      shield: Math.floor(this.player.shield),
      maxShield: this.player.maxShield,
      energy: Math.floor(this.player.energy),
      maxEnergy: this.player.maxEnergy,
      dashCooldownRatio: this.player.dashCooldown / Math.max(0.01, this.player.dashMaxCooldown),
      coins: this.runCoins,
      runGems: this.runGems,
      totalGems: this.meta.soulGems + this.runGems,
      floorLabel: this.floor.stageLabel,
      floorIndex: this.floorIndex,
      biomeName: tBiome(this.floor.biome.id).name,
      roomStatus,
      autoAim: this.meta.autoAim,
      weapons: [...this.player.weapons],
      activeWeaponIdx: this.player.activeWeaponIdx,
      minimap,
      clearedRooms,
      totalRooms: this.floor.rooms.length,
      groundWeapon,
      interactPrompt,
      boss: bossHud,
      bossIntro: this.bossIntro,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      kills: this.runKills,
      dayNumber: this.meta.totalRuns + 1,
      relics: this.build.listRelics(getLanguage()),
      activeBuffs,
    });
  }
}
