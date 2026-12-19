/**
 * IRONCRYPT — typed game event bus (M1 architecture contract, bigger).
 *
 * A tiny strongly-typed pub/sub with NO DOM dependency: the engine emits
 * gameplay events (floor entered, boss defeated, …), and React-side systems
 * (StoryManager now; achievements, relic hooks, replay later) subscribe.
 *
 * Deliberately framework-free so a future swap to a richer bus (e.g. for
 * multiplayer/replay) keeps call sites unchanged.
 */

export interface GameEventMap {
  /** A dungeon floor was entered (context: floor id like '1-1', act index). */
  'floor:entered': { floorId: string; act: number };
  /** A room was entered (room type from dungeon.ts, incl. 'event'). */
  'room:entered': { roomId: number; type: string; floorId: string };
  /** A boss intro cinematic point was reached (boss room entered, pre-fight). */
  'boss:intro': { bossKey: string; floorId: string };
  /** A boss was defeated (bossKey = canonical bossesDefeated entry). */
  'boss:defeated': { bossKey: string };
  /** A hub/world prop was interacted with (scroll_desk, anvil, armory …). */
  'prop:interacted': { propId: string };
  /** A run ended (victory or game over). */
  'run:ended': { victory: boolean; floorId: string; durationSeconds: number };
  /** Returned to the Sanctuary hub (after a run / from title). */
  'hub:entered': null;
  /** A story script started / finished (StoryManager → UI/analytics). */
  'story:started': { scriptId: string };
  'story:ended': { scriptId: string; skipped: boolean };
  /** A story flag was applied (beacon choice, pact, fragment pickups …). */
  'flag:set': { key: string; value: boolean | string };
  /* ---- M2 build system (engine → BuildManager / UI) ---- */
  'enemy:damaged': {
    type: string;
    damage: number;
    isCrit: boolean;
    targetChilled: boolean;
    targetPoisoned: boolean;
  };
  'player:damaged': { amount: number; shieldAbsorbed: number; brokeShield: boolean };
  'player:died': null;
  'room:cleared': { roomId: number; type: string };
  'skill:cast': { heroId: string };
  'pickup:collected': { kind: string };
  /* BuildManager → UI: a perk 3-choice is due (engine paused via hook). */
  'perk:offer': import('../build/buildManager').PerkOffer;
  'relic:acquired': { id: string; name: string; rarity: string };
  /* ---- E2 cutscene director / story NPCs (engine ↔ CutsceneOverlay) ---- */
  /** A cutscene (ActCutsceneScript) started / finished via CutsceneDirector. */
  'cutscene:started': { scriptId: string };
  'cutscene:ended': { scriptId: string; skipped: boolean };
  /** The player pressed [E] near a story NPC (npcId → cutscene/script id). */
  'cutscene:npc_interact': { npcId: string; scriptId: string };
  /* ---- V1-Tier1: 圣殿常驻 NPC 轻量对白（不暂停，App 显示气泡后自动消散）---- */
  'hub:npc_talk': { npcId: string; name: string; zh: string; en: string };
  /* ---- E1-b campaign (act machine → BuildManager) ---- */
  /** An act was entered from the Sanctuary (fresh attempt — resets act nodes). */
  'campaign:act_entered': { act: number };
  /** An act segment (ActFloorConfig 1|2|3) was entered. */
  'campaign:segment_entered': { act: number; segment: 1 | 2 | 3 };
  /** An act boss node was defeated (bossKey = actBossKey(act)). */
  'campaign:boss_defeated': { act: number; bossKey: string };
  /* ---- V2-A: 圣所幕间 + 可选隐藏 Boss ---- */
  /** An act was cleared and the party returned to the Sanctuary (hub interlude trigger). */
  'campaign:hub_interlude': { act: number };
  /** [E] at a 隐藏门 (act 14 霜镜裂隙): App plays the hiddenIntro cutscene. */
  'campaign:hidden_boss_engaged': { act: number; bossKey: string };
  /** The optional hidden boss was defeated (extra rewards already granted engine-side). */
  'campaign:hidden_boss_defeated': { act: number; bossKey: string };
  /* ---- V1-A M3 wiring: 圣像 / 熔炉 (engine → App overlays) ---- */
  /** [E] at a 圣像: App opens ShrineModal (engine holds the 'shrine' pause). */
  'shrine:offer': { shrineId: string; used: boolean };
  /** [E] at the 重铸熔炉: App opens ForgeModal (engine holds the 'forge' pause). */
  'forge:offer': null;
  /* ---- V1-B M3-C wiring: 背包 (engine → App overlay) ---- */
  /** [I] / HUD bag button: App opens InventoryModal (engine holds 'inventory' pause). */
  'inventory:open': { inSanctuary: boolean };
  /** InventoryModal closed from the engine side ([I] toggle) — App syncs state. */
  'inventory:closed': null;
  /* ---- V1-D modes: 誓约 / Boss Rush (engine → App screen sync) ---- */
  /** 圣所 Boss Rush 门开启连战 run —— App 同步切到 PLAYING 屏。 */
  'bossrush:started': { bossCount: number; oathLevel: number };
  /* ---- V1-hotfix（试玩 P0）：任意新局（含圣所门直进地牢）---- */
  /** A fresh dungeon run started —— App 无条件同步 PLAYING 屏 + 关弹窗。 */
  'run:started': { mode: string };
  /* ---- V1-Combat-Juice: 90-mob bestiary first-kill discovery ping ---- */
  /** A vol-1 mob was killed for the FIRST time (bestiaryKills 0→1; never
   *  re-emitted for the same mobId). discoveredCount = distinct mobs found, */
  'bestiary:discovered': { mobId: string; discoveredCount: number; total: number };
  /* ---- V1-Exploration-Loop: 新掉落未读徽标（纯 UI 状态，不入存档）---- */
  /** A new equipment / weapon / story key item entered the bag — App
   *  accumulates the unread count shown on the HUD bag button; opening the
   *  inventory clears it. Consumables deliberately do NOT emit. */
  'loot:unread': { kind: 'equipment' | 'weapon' | 'key_item'; itemId: string };
  /* ---- M5-A achievements (AchievementManager → AchievementToast/Codex) ---- */
  /** An achievement unlocked (deduped — emitted exactly once per unlock). */
  'achievement:unlocked': import('../achievements/achievementManager').AchievementUnlockedPayload;
}

type Handler<K extends keyof GameEventMap> = (payload: GameEventMap[K]) => void;

export class TypedEventBus<M extends object> {
  private handlers = new Map<keyof M, Set<(payload: never) => void>>();

  on<K extends keyof M>(event: K, handler: (payload: M[K]) => void): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as (payload: never) => void);
    return () => this.off(event, handler);
  }

  off<K extends keyof M>(event: K, handler: (payload: M[K]) => void): void {
    this.handlers.get(event)?.delete(handler as (payload: never) => void);
  }

  emit<K extends keyof M>(event: K, payload: M[K]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of set) {
      try {
        (handler as (p: M[K]) => void)(payload);
      } catch (err) {
        // A listener must never break the emit loop (engine keeps running).
        console.error(`[gameBus] listener error on "${String(event)}"`, err);
      }
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}

/** Shared application-wide bus (engine → story/UI systems). */
export const gameBus = new TypedEventBus<GameEventMap>();
