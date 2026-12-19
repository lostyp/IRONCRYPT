/**
 * IRONCRYPT — campaign act machine (E1): 30-act structure state machine.
 *
 * Campaign Roguelite: 30 acts in 3 volumes × 10; each act = intro cutscene →
 * 2–3 floors → act boss → outro. Floor death retries the floor; act-boss
 * death retries the boss; story/fragments/meta persist across everything.
 */

export type VolumeId = 'catacombs' | 'frost' | 'citadel';

export interface ActConfig {
  act: number; // 1..30
  volume: VolumeId;
  /** Floors in this act (2–3): each generates via ActFloorConfig. */
  floors: number;
  /** Act boss key ('boss_warden'…), undefined for transition acts. */
  bossType?: string;
  /** Hidden boss act (14 / 24 / 27) — skippable. */
  hiddenBossType?: string;
  /** Title (zh/en) for the act-select UI and floor banner. */
  title: { zh: string; en: string };
}

export const CAMPAIGN_ACTS: ActConfig[] = [
  // 卷一·石墓 (1–10) — catacombs
  { act: 1, volume: 'catacombs', floors: 3, title: { zh: '灰烬的召唤', en: 'Call of the Ashen' } },
  { act: 2, volume: 'catacombs', floors: 3, title: { zh: '守墓者长廊', en: 'Warden Gallery' } },
  { act: 3, volume: 'catacombs', floors: 3, title: { zh: '无名者墓穴', en: 'Tomb of the Unnamed' } },
  { act: 4, volume: 'catacombs', floors: 3, title: { zh: '屠村旧账', en: 'Village Reckoning' } },
  { act: 5, volume: 'catacombs', floors: 3, title: { zh: '净化骑士团', en: 'Purifier Vanguard' } },
  { act: 6, volume: 'catacombs', floors: 3, title: { zh: '五百人的誓约', en: 'Oath of Five Hundred' } },
  { act: 7, volume: 'catacombs', floors: 3, title: { zh: '血誓回廊', en: 'Blood-Oath Corridor' } },
  { act: 8, volume: 'catacombs', floors: 3, title: { zh: '被侵蚀的守望者', en: 'Corrupted Warden' } },
  { act: 9, volume: 'catacombs', floors: 3, bossType: 'boss_warden', title: { zh: '钢铁守望者', en: 'The Iron Warden' } },
  { act: 10, volume: 'catacombs', floors: 3, title: { zh: '霜下低语', en: 'Whispers Beneath Frost' } },
  // 卷二·霜窟 (11–20) — frost
  { act: 11, volume: 'frost', floors: 3, title: { zh: '霜葬之门', en: 'Frostburial Gate' } },
  { act: 12, volume: 'frost', floors: 3, title: { zh: '深坑回廊', en: 'Deep Pit Gallery' } },
  { act: 13, volume: 'frost', floors: 3, title: { zh: '冰封骑士', en: 'Frozen Knights' } },
  // V2-A: act14 = 常规幕 Boss（镜影哨兵）+ 可选隐藏 Boss（霜镜女妖·白魇，
  // 段 3「霜镜裂隙」门，可跳过）。hiddenBossType 只标隐藏门，不再顶替幕 Boss。
  { act: 14, volume: 'frost', floors: 3, bossType: 'boss_act14_mirror_sentinel', hiddenBossType: 'boss_pale_mirror', title: { zh: '镜中的另一人', en: 'The Other in the Mirror' } },
  { act: 15, volume: 'frost', floors: 3, title: { zh: '信仰的裂口', en: 'Crack in the Faith' } },
  { act: 16, volume: 'frost', floors: 3, title: { zh: '初代锚定者', en: 'The First Anchor' } },
  { act: 17, volume: 'frost', floors: 3, title: { zh: '王陵铸坊', en: 'Royal Forge' } },
  { act: 18, volume: 'frost', floors: 3, title: { zh: '黎明之火', en: 'The Dawnfire' } },
  { act: 19, volume: 'frost', floors: 3, bossType: 'boss_archlich', title: { zh: '冰霜大巫妖', en: 'Cryo Archlich' } },
  { act: 20, volume: 'frost', floors: 3, title: { zh: '导火之线', en: 'The Fuse' } },
  // 卷三·黑曜堡 (21–30) — citadel
  { act: 21, volume: 'citadel', floors: 3, title: { zh: '黑曜堡外环', en: 'Obsidian Outer Ring' } },
  { act: 22, volume: 'citadel', floors: 3, title: { zh: '净化者的低语', en: 'Purifier Whispers' } },
  { act: 23, volume: 'citadel', floors: 3, title: { zh: '深渊的价码', en: "The Abyss's Price" } },
  { act: 24, volume: 'citadel', floors: 3, bossType: 'boss_act24_chain_golem', hiddenBossType: 'boss_oathbroken', title: { zh: '囚禁之塔', en: 'The Prison Tower' } },
  { act: 25, volume: 'citadel', floors: 3, title: { zh: '五百个空位', en: 'Five Hundred Empty Seats' } },
  { act: 26, volume: 'citadel', floors: 3, title: { zh: '信标之间', en: 'Between Seals' } },
  { act: 27, volume: 'citadel', floors: 3, bossType: 'boss_act27_riftwalker', hiddenBossType: 'boss_abyss_echo', title: { zh: '门后的门', en: 'The Door Behind' } },
  { act: 28, volume: 'citadel', floors: 3, title: { zh: '米兰达的福音', en: "Miranda's Gospel" } },
  { act: 29, volume: 'citadel', floors: 3, bossType: 'boss_overlord', title: { zh: '两界交汇点', en: 'Where Worlds Meet' } },
  { act: 30, volume: 'citadel', floors: 3, title: { zh: '铁墓的新晨', en: 'A New Dawn' } },
];

export function actConfig(act: number): ActConfig | undefined {
  return CAMPAIGN_ACTS.find((a) => a.act === act);
}

/** Heritage slots: relics carried between acts (2 → 3 from volume 2). */
export function heritageSlots(act: number): number {
  return act >= 11 ? 3 : 2;
}

/** Save-side cap for heritageRelics (volume-3 slot count). */
export const HERITAGE_SLOTS_MAX = 3;

/**
 * Boss node key for an act (the act boss), if any.
 *
 * V2-A: hidden-boss acts (14/24/27) carry BOTH a regular bossType (the act
 * node) and a skippable hiddenBossType (the optional 隐藏门 boss) — bossType
 * always wins here; the hidden fight never counts as the act boss.
 */
export function actBossKey(act: number): string | undefined {
  const cfg = actConfig(act);
  return cfg ? cfg.bossType ?? cfg.hiddenBossType : undefined;
}

/** Optional hidden-boss key for an act (14/24/27), if any — skippable, extra-reward fight. */
export function hiddenBossKey(act: number): string | undefined {
  return actConfig(act)?.hiddenBossType;
}

/**
 * Clamp a heritage loadout to the act's slot cap: strings only, deduped,
 * first-come-first-kept (id validity is filtered by the caller — actMachine
 * stays dependency-free).
 */
export function normalizeHeritageRelics(ids: unknown, act: number): string[] {
  const list = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : [];
  const out: string[] = [];
  const cap = heritageSlots(act);
  for (const id of list) {
    if (out.includes(id)) continue;
    out.push(id);
    if (out.length >= cap) break;
  }
  return out;
}

/**
 * E1-b: perk 3-choice nodes for an act, DERIVED from ActFloorConfig —
 * one offer on entering each non-first segment (2/3) plus the act's boss
 * node. Replaces the arena's hardcoded 9-floor schedule for campaign mode.
 */
export function campaignPerkSchedule(act: number): { floorKeys: string[]; bossKeys: string[] } {
  const segments = actFloorConfigs(act);
  const floorKeys = segments
    .filter((s) => s.segment >= 2)
    .map((s) => `${act}-${s.segment}`);
  const boss = actBossKey(act);
  return { floorKeys, bossKeys: boss ? [`${act}:${boss}`] : [] };
}

/** Campaign state (persisted in meta v4). */
export interface CampaignState {
  currentAct: number;
  clearedActs: number[];
  maxUnlockedAct: number;
  heritageRelics: string[];
}

export const DEFAULT_CAMPAIGN: CampaignState = {
  currentAct: 1,
  clearedActs: [],
  maxUnlockedAct: 1,
  heritageRelics: [],
};

/** Advance the campaign after clearing an act; returns the next act or null (finale). */
export function advanceAct(state: CampaignState): CampaignState {
  const act = state.currentAct;
  const clearedActs = state.clearedActs.includes(act) ? state.clearedActs : [...state.clearedActs, act].sort((a, b) => a - b);
  const next = act + 1;
  return {
    ...state,
    currentAct: next <= CAMPAIGN_ACTS.length ? next : act,
    clearedActs,
    maxUnlockedAct: Math.max(state.maxUnlockedAct, Math.min(next, CAMPAIGN_ACTS.length)),
  };
}

/** Sanity: 30 acts, unique ids, bosses at 9/19/29, hidden at 14/24/27. */
export const CAMPAIGN_INTEGRITY = {
  total: CAMPAIGN_ACTS.length,
  bossActs: CAMPAIGN_ACTS.filter((a) => a.bossType).map((a) => a.act),
  hiddenBossActs: CAMPAIGN_ACTS.filter((a) => a.hiddenBossType).map((a) => a.act),
};

/** E1-b: 3-segment floor config per act (docs v2.2 — volume progression). */
export interface ActFloorConfig {
  segment: 1 | 2 | 3;
  rooms: number;
  waves: 2 | 3;
  enemiesPerWave: [number, number];
  eliteCount: number;
  envModifier: boolean;
}

const VOLUME_FLOOR_CFG: Record<VolumeId, ActFloorConfig[]> = {
  // V1-A 厚度拍板：卷一每段 7 房 → 8 房（3 段 × 8 = 24 房/幕）。
  catacombs: [
    { segment: 1, rooms: 8, waves: 2, enemiesPerWave: [5, 7], eliteCount: 0, envModifier: false },
    { segment: 2, rooms: 8, waves: 2, enemiesPerWave: [5, 7], eliteCount: 1, envModifier: false },
    { segment: 3, rooms: 8, waves: 3, enemiesPerWave: [5, 7], eliteCount: 1, envModifier: false },
  ],
  frost: [
    { segment: 1, rooms: 8, waves: 2, enemiesPerWave: [6, 8], eliteCount: 1, envModifier: false },
    { segment: 2, rooms: 8, waves: 3, enemiesPerWave: [6, 8], eliteCount: 1, envModifier: true },
    { segment: 3, rooms: 8, waves: 3, enemiesPerWave: [6, 8], eliteCount: 2, envModifier: true },
  ],
  citadel: [
    { segment: 1, rooms: 8, waves: 2, enemiesPerWave: [7, 10], eliteCount: 1, envModifier: false },
    { segment: 2, rooms: 9, waves: 3, enemiesPerWave: [7, 10], eliteCount: 2, envModifier: true },
    { segment: 3, rooms: 9, waves: 3, enemiesPerWave: [7, 10], eliteCount: 2, envModifier: true },
  ],
};

export function actFloorConfigs(act: number): ActFloorConfig[] {
  const cfg = actConfig(act);
  return cfg ? VOLUME_FLOOR_CFG[cfg.volume] : VOLUME_FLOOR_CFG.catacombs;
}

/* ---- V1-hotfix（试玩 P0）：出口门路由 —— 纯函数接缝，可无 DOM 单测 ---- */

/** Where stepping on an exit-door prop (`next_floor`) sends the party. */
export type ExitDoorRoute =
  | { kind: 'campaign_next_segment'; next: 2 | 3 }
  | { kind: 'campaign_complete_act' }
  | { kind: 'dungeon_next_floor' }
  | { kind: 'dungeon_finish_run' };

/**
 * V1-hotfix: hardened exit-door decision. `campaign_complete_act` (which
 * triggers completeCampaignAct → enterHub, the "kicked back to the Sanctuary"
 * bug) may ONLY fire for a healthy campaign run: act set AND segment === 3.
 * Stale/corrupted wiring (act set with no segment, or a leftover act on a
 * plain dungeon run) falls through to the ordinary dungeon path.
 */
export function routeExitDoor(
  campaignAct: number | null,
  campaignSegment: 1 | 2 | 3 | null,
  floorIndex: number,
  stageCount: number,
): ExitDoorRoute {
  if (campaignAct !== null) {
    if (campaignSegment !== null && campaignSegment < 3) {
      return { kind: 'campaign_next_segment', next: (campaignSegment + 1) as 2 | 3 };
    }
    if (campaignSegment === 3) return { kind: 'campaign_complete_act' };
    // Act armed but segment missing = corrupted wiring → plain dungeon path.
  }
  if (floorIndex + 1 >= stageCount) return { kind: 'dungeon_finish_run' };
  return { kind: 'dungeon_next_floor' };
}
