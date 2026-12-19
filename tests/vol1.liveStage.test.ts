/**
 * V1-Live-Stage-Cutscenes regression tests.
 *
 * 卷一实机演剧改造（取消幻灯片静态 CG，方案 1《时空之轮/FF6》式实机像素小人演剧）：
 *   1. stageChoreography 纯函数全覆盖（零 DOM/引擎 import 锁死）：
 *      - resolveStageFocus 5 类焦点（ash→玩家 / soot→煤球 / 具名→当前房真
 *        NPC / Boss→当前房真 Boss / narrator→玩家×对面中点或玩家自身），
 *        含 token 匹配（cage→cagemaster / darian→darian_echo）与 prefer 分流
 *        （boss_entrance 先 Boss）与画外音回落链；
 *      - stepStageCamera 平滑指数逼近 + ε 吸附 + dt 钳制 + 帧率无关性；
 *      - resolveStageZoomTarget（cinematic 1.30 / boss_entrance 1.36 /
 *        减动效 1.08 夹值 / 回弹 1.0）；
 *      - resolveActorEmote 气泡映射（talk / exclaim ! / battle ⚔ / cat ♪，
 *        narrator 无气泡，剧烈才高亮）；
 *      - computeFacingDir 自动对视朝向。
 *   2. CutsceneOverlay 源码契约：卷一（isVol1LiveStage 门禁）绝不渲染全屏
 *      静态 CG <img> 与不透明背景板；8vh 窄黑边 + 柔和四角暗角 + 顶部登场
 *      名牌条 + 字幕条上移；卷二/三（act 11..30）保留经典 CG 剧场零回退；
 *      结束黑边滑出窗口。
 *   3. engine.ts 活舞台契约：setCutsceneStageBeat 接口；仅 'cutscene' 暂停
 *      才演（战斗无伤 100%）；worldTime/粒子/骨骼手势/煤球轻跳/对视/气泡/
 *      Boss windup+符文冲击波全在 stageTick；镜头缩放乘进 getActiveZoom；
 *      stageTick 触不到任何战斗语义函数。
 *   4. App.tsx 接线契约：随 CutsceneState 逐拍同步 + 结束黑边窗口传 exiting。
 *
 * Node-only (tsx --test): 纯逻辑 + 源码契约，零 DOM。
 */

import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  computeFacingDir,
  isVol1LiveStage,
  resolveActorEmote,
  resolveStageFocus,
  resolveStageZoomTarget,
  stepStageCamera,
  STAGE_CAMERA_RATE,
  STAGE_DT_CLAMP,
  STAGE_ZOOM_BOSS_ENTRANCE,
  STAGE_ZOOM_CINEMATIC,
  STAGE_ZOOM_REDUCED_MOTION,
  STAGE_ZOOM_REST,
  type StageAnchor,
} from '../src/game/cutscene/stageChoreography';
import { ACT_BUNDLES_BY_ACT } from '../src/game/story/acts';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p: string) => readFileSync(`${ROOT}${p}`, 'utf8');

const CHOREO_SRC = read('src/game/cutscene/stageChoreography.ts');
const OVERLAY_SRC = read('src/components/CutsceneOverlay.tsx');
const ENGINE_SRC = read('src/game/engine.ts');
const APP_SRC = read('src/App.tsx');

/** Anchor fixture: player + pet + act01 room npc + act01 boss. */
function stageAnchors(): StageAnchor[] {
  return [
    { id: 'ash', x: 100, y: 50, kind: 'player' },
    { id: 'soot', x: 82, y: 60, kind: 'pet' },
    { id: 'npc_act01_vigil', x: 180, y: 70, kind: 'npc' },
    { id: 'boss_act01_otto', x: 210, y: 44, kind: 'boss' },
  ];
}

/** Slice a class method body out of engine.ts source (indentation-bounded). */
function sliceMethod(src: string, header: string): string {
  const start = src.indexOf(header);
  assert.ok(start >= 0, `engine.ts missing ${header}`);
  const bodyStart = src.indexOf('\n', start);
  const rest = src.slice(bodyStart);
  // ends at the first line that is exactly '  }' (two-space indent closing brace)
  const endRel = rest.indexOf('\n  }');
  assert.ok(endRel >= 0, `engine.ts ${header} has no closing brace`);
  return rest.slice(0, endRel);
}

/* -------------------- (1a) live-stage gating -------------------- */

test('isVol1LiveStage: 卷一 cinematic/boss_entrance 才开演，banner 与卷二/三零回退', () => {
  for (const act of [1, 2, 5, 9, 10]) {
    assert.equal(isVol1LiveStage(act, 'cinematic'), true, `act ${act} cinematic`);
    assert.equal(isVol1LiveStage(act, 'boss_entrance'), true, `act ${act} boss_entrance`);
  }
  for (const act of [1, 5, 10]) {
    assert.equal(isVol1LiveStage(act, 'letterbox_banner'), false, `act ${act} banner stays classic`);
  }
  for (const act of [0, -1, 11, 14, 20, 29, 30, 99]) {
    assert.equal(isVol1LiveStage(act, 'cinematic'), false, `act ${act} outside vol-1`);
    assert.equal(isVol1LiveStage(act, 'boss_entrance'), false, `act ${act} boss_entrance outside vol-1`);
  }
});

/* -------------------- (1b) resolveStageFocus: 5 类焦点 -------------------- */

test('focus: ash→玩家 / soot→煤球（锚点原位，kind 正确）', () => {
  const a = stageAnchors();
  const ash = resolveStageFocus('ash', a);
  assert.equal(ash.kind, 'player');
  assert.equal(ash.anchorId, 'ash');
  assert.deepEqual([ash.x, ash.y], [100, 50]);

  const soot = resolveStageFocus('soot', a);
  assert.equal(soot.kind, 'pet');
  assert.equal(soot.anchorId, 'soot');
  assert.deepEqual([soot.x, soot.y], [82, 60]);
});

test('focus: 具名 NPC→当前房真实 NPC（endsWith + token 匹配）', () => {
  const a = stageAnchors();
  const vigil = resolveStageFocus('vigil', a);
  assert.equal(vigil.kind, 'npc');
  assert.equal(vigil.anchorId, 'npc_act01_vigil');
  assert.deepEqual([vigil.x, vigil.y], [180, 70]);
});

test('focus: 具名 Boss→当前房真实 Boss（otto→boss_act01_otto / cage→cagemaster token）', () => {
  const a = stageAnchors();
  const otto = resolveStageFocus('otto', a);
  assert.equal(otto.kind, 'boss');
  assert.equal(otto.anchorId, 'boss_act01_otto');
  assert.deepEqual([otto.x, otto.y], [210, 44]);

  const cageAnchors: StageAnchor[] = [
    { id: 'ash', x: 0, y: 0, kind: 'player' },
    { id: 'soot', x: -10, y: 0, kind: 'pet' },
    { id: 'boss_act05_cagemaster', x: 150, y: 20, kind: 'boss' },
  ];
  const cage = resolveStageFocus('cage', cageAnchors);
  assert.equal(cage.kind, 'boss');
  assert.equal(cage.anchorId, 'boss_act05_cagemaster');
});

test('focus: darian 语境分流 —— act08 回声 NPC 命中 / act09 老板房 prefer boss', () => {
  const act08: StageAnchor[] = [
    { id: 'ash', x: 0, y: 0, kind: 'player' },
    { id: 'soot', x: -10, y: 0, kind: 'pet' },
    { id: 'npc_act08_darian_echo', x: 160, y: 30, kind: 'npc' },
  ];
  const echo = resolveStageFocus('darian', act08);
  assert.equal(echo.kind, 'npc');
  assert.equal(echo.anchorId, 'npc_act08_darian_echo');

  const act09BossRoom: StageAnchor[] = [
    { id: 'ash', x: 0, y: 0, kind: 'player' },
    { id: 'soot', x: -10, y: 0, kind: 'pet' },
    { id: 'boss_warden', x: 190, y: 40, kind: 'boss' },
  ];
  const warden = resolveStageFocus('darian', act09BossRoom, { prefer: 'boss' });
  assert.equal(warden.kind, 'boss');
  assert.equal(warden.anchorId, 'boss_warden');
});

test('focus: prefer=boss 让 lampwright 在登场演出推 Boss，默认推 NPC', () => {
  const a: StageAnchor[] = [
    { id: 'ash', x: 0, y: 0, kind: 'player' },
    { id: 'soot', x: -10, y: 0, kind: 'pet' },
    { id: 'npc_act10_lampwright', x: 170, y: 30, kind: 'npc' },
    { id: 'boss_act10_lampwright', x: 220, y: 40, kind: 'boss' },
  ];
  assert.equal(resolveStageFocus('lampwright', a).anchorId, 'npc_act10_lampwright');
  const entrance = resolveStageFocus('lampwright', a, { prefer: 'boss' });
  assert.equal(entrance.anchorId, 'boss_act10_lampwright');
  assert.equal(entrance.kind, 'boss');
});

test('focus: narrator→玩家×对面中点；无对面→玩家自身；boss_entrance 旁白拍直接给 Boss', () => {
  const a = stageAnchors();
  const mid = resolveStageFocus('narrator', a);
  assert.equal(mid.kind, 'narrator');
  assert.deepEqual([mid.x, mid.y], [(100 + 180) / 2, (50 + 70) / 2]);

  const midUndef = resolveStageFocus(undefined, a);
  assert.equal(midUndef.kind, 'narrator');

  // 登场演出：旁白拍机位给 Boss 本体（他的主场），但不触发说话手势（kind 仍 narrator）
  const entrance = resolveStageFocus('narrator', a, { prefer: 'boss' });
  assert.deepEqual([entrance.x, entrance.y], [210, 44]);
  assert.equal(entrance.kind, 'narrator');
  assert.equal(entrance.anchorId, 'boss_act01_otto');

  const solo: StageAnchor[] = [
    { id: 'ash', x: 64, y: 88, kind: 'player' },
    { id: 'soot', x: 60, y: 92, kind: 'pet' },
  ];
  const alone = resolveStageFocus('narrator', solo);
  assert.equal(alone.kind, 'player');
  assert.deepEqual([alone.x, alone.y], [64, 88]);
});

test('focus: 画外音回落链（keeper 无文本命中→对面在场角色→玩家），空舞台不炸', () => {
  const npcOnly: StageAnchor[] = [
    { id: 'ash', x: 10, y: 10, kind: 'player' },
    { id: 'soot', x: 8, y: 12, kind: 'pet' },
    { id: 'npc_act09_aria', x: 140, y: 40, kind: 'npc' },
  ];
  const keeper = resolveStageFocus('keeper', npcOnly);
  assert.equal(keeper.kind, 'npc');
  assert.equal(keeper.anchorId, 'npc_act09_aria');

  const noActor: StageAnchor[] = [
    { id: 'ash', x: 33, y: 44, kind: 'player' },
    { id: 'soot', x: 30, y: 48, kind: 'pet' },
  ];
  const fallback = resolveStageFocus('ghost', noActor);
  assert.equal(fallback.kind, 'player');
  assert.deepEqual([fallback.x, fallback.y], [33, 44]);

  const empty = resolveStageFocus('ash', []);
  assert.deepEqual([empty.x, empty.y], [0, 0]);
  assert.equal(empty.kind, 'player');
});

/* -------------------- (1c) stage camera: 平滑逼近 + 减动效夹值 -------------------- */

test('zoom target: cinematic 1.30 / boss_entrance 1.36 / 减动效一律收敛 1.08 / 静止 1.0', () => {
  assert.equal(resolveStageZoomTarget('cinematic', false), STAGE_ZOOM_CINEMATIC);
  assert.equal(STAGE_ZOOM_CINEMATIC, 1.3);
  assert.equal(resolveStageZoomTarget('boss_entrance', false), STAGE_ZOOM_BOSS_ENTRANCE);
  assert.equal(STAGE_ZOOM_BOSS_ENTRANCE, 1.36);
  assert.equal(resolveStageZoomTarget('cinematic', true), STAGE_ZOOM_REDUCED_MOTION);
  assert.equal(resolveStageZoomTarget('boss_entrance', true), STAGE_ZOOM_REDUCED_MOTION);
  assert.equal(STAGE_ZOOM_REDUCED_MOTION, 1.08);
  assert.equal(STAGE_ZOOM_REST, 1.0);
});

test('stepStageCamera: 单调平滑逼近 + 最终 ε 吸附到目标', () => {
  let z = 1.0;
  let prev = z;
  for (let i = 0; i < 240; i++) {
    z = stepStageCamera(z, 1.3, 1 / 60);
    assert.ok(z >= prev - 1e-12, `non-monotonic at frame ${i}`);
    assert.ok(z <= 1.3 + 1e-12, 'overshoot past target');
    prev = z;
  }
  assert.equal(z, 1.3, 'must land exactly on target via epsilon snap');
  // 90% 里程大约在 ~0.72s（rate=3.2）—— 不拖沓也不突兀
  let early = 1.0;
  for (let i = 0; i < 43; i++) early = stepStageCamera(early, 1.3, 1 / 60);
  assert.ok(early > 1.24 && early < 1.3, `0.72s progress out of band: ${early}`);
});

test('stepStageCamera: 帧率无关（≤dt 钳制时一次大步 ≈ 多个小步）、dt=0/负值不动、超上限夹紧', () => {
  // exponential smoothing: 同一累计时长（且都 ≤ STAGE_DT_CLAMP）的两条路径终点一致
  let big = stepStageCamera(1.0, 1.36, STAGE_DT_CLAMP);
  let small = 1.0;
  for (let i = 0; i < 6; i++) small = stepStageCamera(small, 1.36, 1 / 60);
  assert.ok(Math.abs(big - small) < 1e-6, `frame-rate dependence: ${big} vs ${small}`);

  assert.equal(stepStageCamera(1.0, 1.3, 0), 1.0);
  assert.equal(stepStageCamera(1.0, 1.3, -0.02), 1.0);
  // 超大 dt 只能算一帧 STAGE_DT_CLAMP，绝不瞬移到目标
  const clamped = stepStageCamera(1.0, 1.3, 5);
  const oneClamp = stepStageCamera(1.0, 1.3, STAGE_DT_CLAMP);
  assert.equal(clamped, oneClamp);
  assert.ok(clamped < 1.3);
  // 缩放回弹同样平滑（1.30 → 1.0）
  let back = 1.3;
  for (let i = 0; i < 240; i++) back = stepStageCamera(back, 1.0, 1 / 60);
  assert.equal(back, 1.0);
  assert.equal(STAGE_CAMERA_RATE, 3.2);
});

/* -------------------- (1d) resolveActorEmote: 气泡映射 -------------------- */

test('emote: narrator/空拍无气泡（克制），talk 为默认纯气泡', () => {
  assert.equal(resolveActorEmote(null), null);
  assert.equal(resolveActorEmote(undefined), null);
  assert.equal(resolveActorEmote({}), null);
  assert.equal(resolveActorEmote({ speakerId: 'narrator', text: '北境的雨下了三天三夜。' }), null);

  const talk = resolveActorEmote({ speakerId: 'vigil', text: '北境的人叫「灰烬」。' });
  assert.equal(talk?.kind, 'talk');
  assert.equal(talk?.glyph, '');
});

test('emote: 剧烈台词才高亮（shake→⚔ / flash→!），文本感叹号→!', () => {
  assert.deepEqual(resolveActorEmote({ speakerId: 'otto', effect: 'shake' }), { kind: 'battle', glyph: '⚔' });
  assert.deepEqual(resolveActorEmote({ speakerId: 'vigil', effect: 'flash' }), { kind: 'exclaim', glyph: '!' });
  assert.deepEqual(resolveActorEmote({ speakerId: 'ash', text: '站住！' }), { kind: 'exclaim', glyph: '!' });
  assert.deepEqual(resolveActorEmote({ speakerId: 'ash', text: 'Wait!' }), { kind: 'exclaim', glyph: '!' });
});

test('emote: 煤球说话→cat ♪（轻跳配音符），剧烈 effect 优先级更高', () => {
  assert.deepEqual(resolveActorEmote({ speakerId: 'soot', text: '喵。' }), { kind: 'cat', glyph: '♪' });
  assert.deepEqual(resolveActorEmote({ speakerId: 'soot', effect: 'shake' }), { kind: 'battle', glyph: '⚔' });
});

/* -------------------- (1e) computeFacingDir: 自动对视 -------------------- */

test('facing: 互相对视（+1 右 / -1 左），引擎 facing 语义锁定', () => {
  assert.equal(computeFacingDir(100, 210), 1);
  assert.equal(computeFacingDir(210, 100), -1);
  assert.equal(computeFacingDir(100, 100.5), 1); // 同位不翻转（>= 归右）
  // 对视: player 望向 boss，boss 望向 player
  const a = stageAnchors();
  const playerFacing = computeFacingDir(a[0].x, a[3].x);
  const bossFacing = computeFacingDir(a[3].x, a[0].x);
  assert.equal(playerFacing, 1);
  assert.equal(bossFacing, -1);
  assert.notEqual(playerFacing, bossFacing);
});

/* -------------------- (1f) 纯模块红线：零 DOM / 零引擎 import -------------------- */

test('stageChoreography 零 DOM/引擎 import（纯模块红线）', () => {
  assert.equal(/from\s+['"](react|react-dom|.*engine.*|.*\/dom.*)['"]/.test(CHOREO_SRC), false);
  assert.equal(/document\.|window\.|requestAnimationFrame|getElementById/.test(CHOREO_SRC), false);
});

/* -------------------- (2) CutsceneOverlay 源码契约 -------------------- */

test('overlay: 卷一实机演剧绝不渲染全屏静态 CG <img> 与不透明背景板', () => {
  // CG <img> 整块（Ken Burns 容器）被 !liveStage 门禁
  assert.ok(OVERLAY_SRC.includes('!isBanner && !liveStage && ('), 'CG stage block must be gated off for live stage');
  // 不透明背景板同样被 !liveStage 门禁
  const backdrop = OVERLAY_SRC.slice(OVERLAY_SRC.indexOf('完全无背景板'));
  assert.ok(backdrop.includes('!liveStage &&'), 'opaque backdrop gated off for live stage');
  // img 与背景板都在同一门禁块内（结构性：img 出现在 CG 块内）
  const cgBlockStart = OVERLAY_SRC.indexOf('{!isBanner && !liveStage && (');
  assert.ok(cgBlockStart > 0);
  const cgBlock = OVERLAY_SRC.slice(cgBlockStart, cgBlockStart + 1800);
  assert.ok(cgBlock.includes('<img'), 'sanity: classic CG img lives inside the gated block');
  assert.ok(cgBlock.includes('AmbientParticleLayer'), 'CG ambient layer only in classic block');
});

test('overlay: 卷一 8vh 窄黑边 + 柔和四角径向暗角（中心透明）+ 滑出动画', () => {
  assert.ok(OVERLAY_SRC.includes("liveStage ? 'bottom-[8vh]'"), 'subtitle rides above the 8vh bar');
  assert.ok(OVERLAY_SRC.includes("height: '8vh'"), 'slim 8vh bars present');
  assert.ok(OVERLAY_SRC.includes('radial-gradient(ellipse 74% 60% at 50% 46%'), 'soft corner vignette');
  assert.ok(OVERLAY_SRC.includes('rgba(0,0,0,0) 52%'), 'vignette center fully transparent');
  assert.ok(OVERLAY_SRC.includes('cutLetterboxIn 0.55s ease-out both'), 'bars slide in smoothly');
  assert.ok(OVERLAY_SRC.includes('cutLetterboxOutTop'), 'exit: top bar slides out');
  assert.ok(OVERLAY_SRC.includes('cutLetterboxOutBottom'), 'exit: bottom bar slides out');
  // 经典 11vh 黑边仍在（卷二/三 cinematic 零回退）
  assert.ok(OVERLAY_SRC.includes("height: '11vh'"), 'classic 11vh bars kept for acts 11-30');
});

test('overlay: boss_entrance 名牌条贴顶（不遮中央 Boss），经典居中卡保留给卷二/三', () => {
  assert.ok(OVERLAY_SRC.includes("top: 'calc(8vh + 10px)'"), 'live nameplate hugs the top bar');
  const livePlate = OVERLAY_SRC.slice(OVERLAY_SRC.indexOf('isBossEntrance && liveStage'));
  assert.ok(livePlate.includes('justify-center'), 'nameplate strip centered horizontally');
  // 经典居中卡（justify-center + 竖排 flex-col）仍被 !liveStage 门禁
  const classicCard = OVERLAY_SRC.slice(OVERLAY_SRC.indexOf('arrival card + name banner (classic'));
  assert.ok(classicCard.includes('!liveStage'), 'classic centered boss card gated to non-live');
  assert.ok(classicCard.includes('justify-center'), 'classic card stays centered');
});

test('overlay: 底部像素字幕条/打字机/抉择/历史/Skip 全量保留（零回退）', () => {
  assert.ok(OVERLAY_SRC.includes('26'), 'typewriter 26ms/char kept');
  assert.ok(OVERLAY_SRC.includes('visibleChoices'), 'requiresFlag-filtered choices kept');
  assert.ok(OVERLAY_SRC.includes('LOG (H)'), 'history button kept');
  assert.ok(OVERLAY_SRC.includes('SKIP »'), 'skip button kept');
  assert.ok(OVERLAY_SRC.includes("case 'Enter':"), 'Enter/Space advance kept');
  assert.ok(OVERLAY_SRC.includes('advanceOrChoose'), 'typewriter complete→advance flow kept');
});

/* -------------------- (3) engine.ts 活舞台契约 -------------------- */

test('engine: setCutsceneStageBeat 公共接口（App 随 CutsceneState 同步）', () => {
  assert.ok(ENGINE_SRC.includes('public setCutsceneStageBeat(info: StageBeatInfo | null): void'));
  // App: active 标记来自 isVol1LiveStage + 逐拍 speakerId/effect + 结束置 null
  assert.ok(APP_SRC.includes("import { isVol1LiveStage } from './game/cutscene/stageChoreography'"));
  assert.ok(APP_SRC.includes('setCutsceneStageBeat({'), 'per-beat stage sync present');
  assert.ok(APP_SRC.includes("active: isVol1LiveStage(script.act, script.presentation)"));
  assert.ok(APP_SRC.includes('speakerId: lineBeat?.speakerId'));
  assert.ok(APP_SRC.includes('setCutsceneStageBeat(null)'), 'stage cleared on cutscene end');
});

test('engine: 舞台只在「仅 cutscene 暂停」时演 —— 100% 战斗无伤', () => {
  const guard = sliceMethod(ENGINE_SRC, 'private isStageOnlyPaused(): boolean');
  assert.ok(guard.includes("this.pauseReasons.size === 1 && this.pauseReasons.has('cutscene')"),
    'stage requires the cutscene pause to be the ONLY pause');
  // stageTick 在 loop 内、update 之外（暂停期仍被每帧驱动）
  const loopIdx = ENGINE_SRC.indexOf('private loop = (now: number)');
  const loopBody = ENGINE_SRC.slice(loopIdx, loopIdx + 1200);
  assert.ok(loopBody.includes('this.stageTick(dt)'), 'loop drives the stage tick');
  assert.ok(loopBody.indexOf('this.stageTick(dt)') < loopBody.indexOf('this.render()'), 'stage tick before render');
});

test('engine: 活舞台动画全在 stageTick（worldTime/粒子/手势/轻跳/对视/气泡/符文波）', () => {
  const tick = sliceMethod(ENGINE_SRC, 'private stageTick(dt: number): void');
  assert.ok(tick.includes('resolveStageZoomTarget'), 'zoom target per presentation');
  assert.ok(tick.includes('stepStageCamera(this.stageZoom'), 'zoom smoothing');
  assert.ok(tick.includes('this.worldTime += dt'), 'torches / rig idle frames keep breathing');
  assert.ok(tick.includes('this.updateParticles(dt)'), 'weather/ambient particles keep drifting');
  assert.ok(tick.includes('resolveStageFocus'), 'camera focus per speaker');
  assert.ok(tick.includes('computeFacingDir'), 'actors auto-face each other');
  assert.ok(tick.includes("beat.speakerId === 'soot'"), 'soot light hop branch');
  assert.ok(tick.includes('resolveActorEmote'), 'head emote bubble');
  assert.ok(tick.includes('emitStageRuneWave'), 'boss entrance rune shockwave');
  assert.ok(tick.includes("=== 'boss_entrance'"), 'entrance-only windup branch');
  // 收演回弹：非舞台期目标缩放恒 1.0
  assert.ok(tick.includes(': 1.0'), 'rest zoom 1.0 when not staging');
});

test('engine: stageTick 触不到任何战斗语义（无伤红线）', () => {
  const tick = sliceMethod(ENGINE_SRC, 'private stageTick(dt: number): void');
  for (const banned of ['damageEnemy', 'updateEnemies', 'updatePlayer(', 'updateBossAI', 'fireWeapon', 'spawnProjectile', 'updateProjectiles', 'updateHazards', 'damagePlayer', 'grantLoot']) {
    assert.equal(tick.includes(banned), false, `stage tick must not touch ${banned}`);
  }
});

test('engine: Boss 登场 windup 蓄力 + 脚下符文冲击波粒子（金/青铜）', () => {
  const api = sliceMethod(ENGINE_SRC, 'public setCutsceneStageBeat(info: StageBeatInfo | null): void');
  assert.ok(api.includes("boss.state = 'windup'"), 'boss holds a windup stance');
  assert.ok(api.includes('emitStageRuneWave'), 'first rune wave fires on stage start');
  assert.ok(api.includes('this.pet.y = this.stagePetBaseY'), 'soot hop restored on stage end');
  const wave = sliceMethod(ENGINE_SRC, 'private emitStageRuneWave(x: number, y: number): void');
  assert.ok(wave.includes("'#f59e0b'") && wave.includes("'#c99762'"), 'amber/bronze rune particles');
  assert.ok(wave.includes('this.particles.push'), 'rune wave rides the particle system');
});

test('engine: 演剧推镜乘进 getActiveZoom，静止零影响', () => {
  const zoom = sliceMethod(ENGINE_SRC, 'private getActiveZoom(): number');
  assert.ok(zoom.includes('this.stageZoom'), 'stage zoom factor applied');
  assert.ok(zoom.includes('if (this.stageZoom !== 1.0)'), 'zero-cost passthrough at rest');
  assert.ok(zoom.includes('* this.stageZoom'), 'multiplied into the active zoom');
});

test('engine: 头顶像素气泡渲染在世界空间 emissive 层', () => {
  const emote = sliceMethod(ENGINE_SRC, 'private renderStageEmote(ctx: CanvasRenderingContext2D): void');
  assert.ok(emote.includes('resolveActorEmote') === false, 'render reads prepared state only');
  assert.ok(emote.includes("'#c99762'"), 'bronze bubble border');
  assert.ok(emote.includes('"Press Start 2P"'), 'pixel font glyph');
  const renderIdx = ENGINE_SRC.indexOf('private render() {');
  const render = ENGINE_SRC.slice(renderIdx, renderIdx + 3500);
  assert.ok(render.includes('this.renderStageEmote(ctx)'), 'wired into the world-space pass');
});

test('engine: 演剧追光 —— 舞台激活时焦点处柔和剧场光（暗房可读性）', () => {
  const light = ENGINE_SRC.slice(ENGINE_SRC.indexOf('2.5 V1-Live-Stage 演剧追光'), ENGINE_SRC.indexOf('3. Glowing World Props'));
  assert.ok(light.includes('this.stageBeat?.active'), 'gated on stage active');
  assert.ok(light.includes('this.isStageOnlyPaused()'), 'gated on stage-only pause');
  assert.ok(light.includes('this.stageFocusPt'), 'reads the stage focus point');
  assert.ok(light.includes('stampLight'), 'stamps a lightmap light');
  const tick = sliceMethod(ENGINE_SRC, 'private stageTick(dt: number): void');
  assert.ok(tick.includes('stageFocusPt'), 'stage tick updates the focus point');
});

/* -------------------- (4) App 接线：结束黑边窗口 -------------------- */

test('app: 过场结束保留 520ms 黑边滑出窗口并传 exiting', () => {
  assert.ok(APP_SRC.includes('stageExitBars'), 'exit window state');
  assert.ok(APP_SRC.includes('520'), 'exit window duration');
  assert.ok(APP_SRC.includes('priorStageScriptRef'), 'only vol-1 live stages get the exit window');
  const overlayRender = APP_SRC.slice(APP_SRC.indexOf('E2-b act cutscene overlay'));
  assert.ok(overlayRender.includes('exiting'), 'exiting prop passed to CutsceneOverlay');
});

test('app: 卷一实机演剧期间 GameHud 淡出隐藏（黑边不裁血条、旧 bossIntro 卡不与新名牌重叠）', () => {
  assert.ok(APP_SRC.includes('liveStageHudHidden'), 'hud-hidden flag derived from the live-stage gate');
  const hudWrap = APP_SRC.slice(APP_SRC.indexOf('{/* Active HUD */}'), APP_SRC.indexOf('{/* Active HUD */}') + 400);
  assert.ok(hudWrap.includes('liveStageHudHidden ? \'pointer-events-none opacity-0\''), 'hidden = invisible + no ghost clicks');
  assert.ok(hudWrap.includes('transition-opacity duration-500'), 'smooth fade, syncs with bar slide-out');
});

/* -------------------- (5) 数据可达：3 张实机截图的脚本链路 -------------------- */

test('story: Act01 intro / Act01 Otto / Act09 Darian 登场脚本在位（截图链路）', () => {
  const act01 = ACT_BUNDLES_BY_ACT[1];
  const act09 = ACT_BUNDLES_BY_ACT[9];
  assert.equal(act01?.intro?.presentation, 'cinematic');
  assert.equal(act01?.intro?.act, 1);
  assert.ok(act01?.bossIntro, 'act01 boss_intro (Otto entrance) exists');
  assert.equal(act01.bossIntro.presentation, 'boss_entrance');
  assert.equal(act01.boss?.id, 'boss_act01_otto');
  assert.ok(act09?.bossIntro, 'act09 boss_intro (Darian entrance) exists');
  assert.equal(act09.bossIntro.presentation, 'boss_entrance');
  // 卷一 intro 全部有 cg beat（历史资产仍在，经典模式幕自用；live 模式忽略）
  assert.ok(act01.intro.beats.some((b) => b.kind === 'cg'));
});
