/**
 * IRONCRYPT — V1-Live-Stage-Cutscenes: 实机演剧导演层（纯逻辑模块）。
 *
 * 卷一（act 1..10）的 `cinematic` / `boss_entrance` 演出彻底取消幻灯片静态
 * CG：CutsceneOverlay 只保留上下窄电影黑边 + 底部字幕条，舞台背景完全透明，
 * 由引擎在「仅 cutscene 暂停」时继续 60fps 驱动真实地牢/圣殿画面 —— 火把、
 * 天气粒子、骨骼待机帧全部活着，本模块负责「怎么演」：
 *
 *   - resolveStageFocus(): 按当前说话者解析镜头焦点（ash→玩家 / soot→煤球 /
 *     NPC→当前房真实 NPC / Boss→当前房真实 Boss / narrator→玩家与对面角色
 *     中点，无对面角色时回落玩家自身）；
 *   - stepStageCamera(): 演剧缩放的平滑插值（指数逼近 + ε 吸附，帧率无关）；
 *   - resolveStageZoomTarget(): 演出目标缩放（cinematic 1.30× / boss_entrance
 *     1.36×；无障碍减动效（settings.screenShake === false，M5-B 防晕动守门）
 *     收敛到 1.08×；演出结束回弹 1.0×）;
 *   - resolveActorEmote(): 说话角色头顶紧凑像素演出气泡（talk / exclaim ! /
 *     battle ⚔ / cat ♪），非剧烈台词克制不花哨（narrator 无气泡）；
 *   - computeFacingDir(): 让灰烬与对面 NPC/Boss 演戏时自动转身对视。
 *
 * 红线：零 DOM、零引擎 import —— 只做纯计算，tests/vol1.liveStage.test.ts
 * 全覆盖单测。卷二/卷三（act > 10）不经过本模块（isVol1LiveStage=false），
 * 演出保持原样零回退。
 */

/** Engine pause shape mirrored structurally (no import — pure module). */
export interface StageBeatInfo {
  active: boolean;
  act: number;
  presentation: string;
  speakerId?: string;
  effect?: string;
}

/** One present actor on the live stage (player / pet / npc / boss). */
export interface StageAnchor {
  /** Stable actor id: 'ash' | 'soot' | npcId ('npc_act01_vigil') | boss catalog key ('boss_act01_otto'). */
  id: string;
  x: number;
  y: number;
  kind: 'player' | 'pet' | 'npc' | 'boss';
}

export type StageFocusKind = 'player' | 'pet' | 'npc' | 'boss' | 'narrator';

export interface StageFocus {
  x: number;
  y: number;
  kind: StageFocusKind;
  /** Matched anchor id (null for narrator midpoints / pure fallbacks). */
  anchorId: string | null;
}

/* ----------------------------- tuning constants --------------------------- */

/** cinematic 演出推镜目标（1.0 → 1.30×）。 */
export const STAGE_ZOOM_CINEMATIC = 1.3;
/** boss_entrance 登场推镜目标（可推至 1.36×）。 */
export const STAGE_ZOOM_BOSS_ENTRANCE = 1.36;
/** 无障碍减动效开启时的收敛缩放（几乎无推近感）。 */
export const STAGE_ZOOM_REDUCED_MOTION = 1.08;
/** 静止缩放（演出结束回弹值）。 */
export const STAGE_ZOOM_REST = 1.0;
/** 指数逼近速率（1/s）：~0.7s 走完 90% 推镜，平滑但不拖沓。 */
export const STAGE_CAMERA_RATE = 3.2;
/** dt 上限（秒），与引擎 loop 同口径，防止切后台后跳变。 */
export const STAGE_DT_CLAMP = 0.1;
/** ε 吸附阈值：差值小于此值直接贴合目标。 */
export const STAGE_EPSILON = 0.0005;

/* ---------------------------- live-stage gating --------------------------- */

/**
 * 卷一实机演剧门禁：act 1..10 且 presentation 为 cinematic / boss_entrance。
 * letterbox_banner 本就不遮挡画面（零回退），卷二/卷三一律 false。
 */
export function isVol1LiveStage(act: number, presentation: string): boolean {
  if (!(act >= 1 && act <= 10)) return false;
  return presentation === 'cinematic' || presentation === 'boss_entrance';
}

/* ------------------------------ stage focus -------------------------------- */

/**
 * 文本匹配：anchor id 的任一下划线 token 以 speaker 开头（≥3 字符防误伤），
 * 或整个 id 以 `_speaker` 结尾。'cage'→'boss_act05_cagemaster' ✓、
 * 'darian'→'npc_act08_darian_echo' ✓、'vigil'→'npc_act01_vigil' ✓。
 */
function anchorMatches(anchorId: string, speakerId: string): boolean {
  if (anchorId === speakerId) return true;
  if (anchorId.endsWith(`_${speakerId}`)) return true;
  if (speakerId.length < 3) return false;
  return anchorId.split('_').some((tok) => tok.length >= 3 && tok.startsWith(speakerId));
}

function midpoint(a: StageAnchor, b: StageAnchor): StageFocus {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, kind: 'narrator', anchorId: null };
}

/**
 * 按当前说话者解析演剧镜头焦点。
 *
 * - 'ash' → 玩家；'soot' → 煤球；
 * - 其他具名说话者 → 当前房真实 NPC / Boss（文本匹配；匹配不到时回落到
 *   「对面在场角色」—— prefer='boss' 先 Boss 后 NPC，默认先 NPC 后 Boss；
 *   都不在场则回落玩家自身，镜头稳住不乱飞）；
 * - 'narrator' / 未具名 → 玩家与对面角色中点（无对面角色 → 玩家自身）。
 */
export function resolveStageFocus(
  speakerId: string | undefined,
  anchors: StageAnchor[],
  opts?: { prefer?: 'boss' | 'npc' },
): StageFocus {
  const player = anchors.find((a) => a.kind === 'player') ?? anchors[0];
  const byKind = (kind: StageAnchor['kind']) => anchors.filter((a) => a.kind === kind);

  // --- narrator: 玩家 × 对面角色中点（克制、信息量最大的机位）；
  // boss_entrance 登场演出例外 —— 旁白拍也直接给 Boss（这是他的主场）。 ---
  if (!speakerId || speakerId === 'narrator') {
    const bossAnchor = byKind('boss')[0] ?? null;
    if (opts?.prefer === 'boss' && bossAnchor) {
      return { x: bossAnchor.x, y: bossAnchor.y, kind: 'narrator', anchorId: bossAnchor.id };
    }
    const opposing =
      (opts?.prefer === 'boss' ? byKind('boss')[0] ?? byKind('npc')[0] : byKind('npc')[0] ?? byKind('boss')[0]) ?? null;
    if (player && opposing) return midpoint(player, opposing);
    return player
      ? { x: player.x, y: player.y, kind: 'player', anchorId: player.id }
      : { x: 0, y: 0, kind: 'player', anchorId: null };
  }

  if (speakerId === 'ash') {
    return player
      ? { x: player.x, y: player.y, kind: 'player', anchorId: player.id }
      : { x: 0, y: 0, kind: 'player', anchorId: null };
  }
  if (speakerId === 'soot') {
    const pet = byKind('pet')[0];
    if (pet) return { x: pet.x, y: pet.y, kind: 'pet', anchorId: pet.id };
    return player
      ? { x: player.x, y: player.y, kind: 'player', anchorId: player.id }
      : { x: 0, y: 0, kind: 'player', anchorId: null };
  }

  // --- 具名 NPC / Boss：先文本匹配（prefer 决定 npc/boss 谁先），再按类回落 ---
  const primary: StageAnchor['kind'] = opts?.prefer === 'boss' ? 'boss' : 'npc';
  const secondary: StageAnchor['kind'] = primary === 'boss' ? 'npc' : 'boss';
  for (const kind of [primary, secondary] as const) {
    const hit = byKind(kind).find((a) => anchorMatches(a.id, speakerId));
    if (hit) return { x: hit.x, y: hit.y, kind, anchorId: hit.id };
  }
  // 文本未命中（如画外音）→ 对面在场角色；再不行 → 玩家（镜头绝不悬空）。
  const opposing = (opts?.prefer === 'boss' ? byKind('boss')[0] ?? byKind('npc')[0] : byKind('npc')[0] ?? byKind('boss')[0]) ?? null;
  if (opposing) return { x: opposing.x, y: opposing.y, kind: opposing.kind, anchorId: opposing.id };
  return player
    ? { x: player.x, y: player.y, kind: 'player', anchorId: player.id }
    : { x: 0, y: 0, kind: 'player', anchorId: null };
}

/* ------------------------------ stage camera ------------------------------- */

/** 演出目标缩放：boss_entrance 1.36 / cinematic 1.30；减动效一律 1.08。 */
export function resolveStageZoomTarget(presentation: string, reducedMotion: boolean): number {
  if (reducedMotion) return STAGE_ZOOM_REDUCED_MOTION;
  return presentation === 'boss_entrance' ? STAGE_ZOOM_BOSS_ENTRANCE : STAGE_ZOOM_CINEMATIC;
}

/**
 * 演剧缩放平滑插值：帧率无关的指数逼近 + ε 吸附。引擎对 zoom 与运镜
 * x/y 各轴都复用本函数（同一条轨迹语感）。dt 负值按 0 处理，超上限夹紧。
 */
export function stepStageCamera(current: number, target: number, dt: number, rate: number = STAGE_CAMERA_RATE): number {
  const step = Math.max(0, Math.min(STAGE_DT_CLAMP, dt));
  if (step <= 0) return current;
  const next = current + (target - current) * (1 - Math.exp(-step * rate));
  return Math.abs(target - next) < STAGE_EPSILON ? target : next;
}

/* ------------------------------ actor emote -------------------------------- */

export type StageEmoteKind = 'talk' | 'exclaim' | 'battle' | 'cat';

export interface StageEmote {
  kind: StageEmoteKind;
  /** 头顶气泡字形（talk 为无字素的纯气泡，克制）。 */
  glyph: string;
}

/**
 * 按台词与 effect 返回说话角色头顶演出气泡：
 * - narrator / 未具名 → null（旁白不给任何角色加戏）；
 * - effect 'shake' → battle ⚔；'flash' → exclaim !（剧烈台词才高亮）；
 * - 煤球说话 → cat ♪（轻跳 + 音符）；
 * - 文本以 ！/! 结尾 → exclaim !；
 * - 其余 → talk（纯气泡，非剧烈台词克制不花哨）。
 */
export function resolveActorEmote(
  beat: { speakerId?: string; effect?: string; text?: string } | null | undefined,
): StageEmote | null {
  if (!beat || !beat.speakerId || beat.speakerId === 'narrator') return null;
  if (beat.effect === 'shake') return { kind: 'battle', glyph: '⚔' };
  if (beat.effect === 'flash') return { kind: 'exclaim', glyph: '!' };
  if (beat.speakerId === 'soot') return { kind: 'cat', glyph: '♪' };
  if (beat.text && /[!！]\s*$/.test(beat.text)) return { kind: 'exclaim', glyph: '!' };
  return { kind: 'talk', glyph: '' };
}

/* ------------------------------ actor facing ------------------------------- */

/**
 * 演戏自动对视朝向：from 演员 Should face to 演员。引擎 facing 语义：
 * +1 = 面向右（精灵默认朝向），-1 = 面向左。同 x 轴位（|dx|<1）不翻转。
 */
export function computeFacingDir(fromX: number, toX: number): 1 | -1 {
  return toX >= fromX ? 1 : -1;
}
