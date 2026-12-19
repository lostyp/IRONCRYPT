/**
 * IRONCRYPT — V1-Combat-Juice batch tests (bigger 派单 msg_f91b782b1beb).
 *
 * 覆盖验收四组：
 *  (1) 精英铭牌纯格式化（中/英 + 首词缀 [tag]；无词缀/未知词缀降级；
 *      render 黑描边契约；vol-2/3 走旧 eliteNameplate 的红线不变式）；
 *  (2) `bestiary:discovered` 仅首杀发射且计数准确（二杀沉默）——
 *      tickBestiaryKill 行为级 + engine killEnemy 源码契约 +
 *      gameBus 类型与回路 + BestiaryToast 挂载/清理契约；
 *  (3) 全部 16 种 Vol1BehaviorId 均映射到合法音效分类无遗漏 +
 *      ≥75ms 节流纯函数边界 + 无头 mobAttack 烟雾；
 *  (4) 死亡结算面板防误触（summaryGuard 纯函数 + Overlays 吞键/抹焦点
 *      契约 + App onRunEnd blur 契约）。
 *
 * 引擎本体依赖 canvas/DOM（仓库无既有单测实例化 GameEngine），按仓库既有
 * 惯例用源码契约测试（readFileSync + methodBody，同
 * v1.sanctuaryJump.test.ts）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ELITE_AFFIXES,
} from '../src/game/entities/classes';
import {
  formatVol1EliteNameplate,
  tickBestiaryKill,
  VOL1_MOBS,
  type Vol1BehaviorId,
} from '../src/game/entities/vol1Mobs';
import {
  MOB_ATTACK_MIN_GAP_MS,
  MOB_ATTACK_SOUNDS,
  MOB_ATTACK_SOUND_CATEGORIES,
  mobAttackGapOk,
  audio,
} from '../src/game/audio';
import {
  SUMMARY_KEY_GUARD_MS,
  isMistouchRiskKey,
  isSummaryGuardActive,
  shouldSwallowSummaryKey,
} from '../src/components/summaryGuard';
import { gameBus } from '../src/game/events/gameBus';

const ENGINE_SRC = readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');
const BUS_SRC = readFileSync(new URL('../src/game/events/gameBus.ts', import.meta.url), 'utf8');
const APP_SRC = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const RENDER_SRC = readFileSync(new URL('../src/game/entities/render.ts', import.meta.url), 'utf8');
const OVERLAYS_SRC = readFileSync(new URL('../src/components/Overlays.tsx', import.meta.url), 'utf8');
const TOAST_SRC = readFileSync(new URL('../src/components/BestiaryToast.tsx', import.meta.url), 'utf8');

/** Slice a class-method body (signature line → its 2-space closing brace). */
function methodBody(src: string, signature: string): string {
  const start = src.indexOf(signature);
  assert.ok(start >= 0, `source contract: "${signature}" not found`);
  const end = src.indexOf('\n  }', start);
  assert.ok(end > start, `source contract: "${signature}" closing brace not found`);
  return src.slice(start, end);
}

const ALL_BEHAVIORS: Vol1BehaviorId[] = [
  'slash_rush',
  'shield_bash',
  'spread_3',
  'sniper_line',
  'lob_pool',
  'boomerang_axe',
  'ring_8',
  'spiral_volley',
  'wall_charge',
  'blink_backstab',
  'suicide_burst',
  'cross_turret',
  'summon_adds',
  'support_buff',
  'cone_spray',
  'homing_arc',
];

/* ============ (1) 精英铭牌纯格式化 ============ */

test('formatVol1EliteNameplate — zh: ★ 名 [首词缀]', () => {
  assert.equal(formatVol1EliteNameplate('苔藓史莱姆', ['affix_bulwark'], 'zh'), '★ 苔藓史莱姆 [铁壁]');
  assert.equal(formatVol1EliteNameplate('骸骨游魂', ['affix_swift'], 'zh'), '★ 骸骨游魂 [迅捷]');
});

test('formatVol1EliteNameplate — en: ★ Name [Affix]', () => {
  assert.equal(formatVol1EliteNameplate('Moss Slime', ['affix_bulwark'], 'en'), '★ Moss Slime [Bulwark]');
  assert.equal(formatVol1EliteNameplate('Bone Wraith', ['affix_swift'], 'en'), '★ Bone Wraith [Swift]');
});

test('formatVol1EliteNameplate — 多词缀只取首条主词缀（屏幕干净）', () => {
  const ids = ELITE_AFFIXES.slice(0, 2).map((a) => a.id);
  const out = formatVol1EliteNameplate('苔藓史莱姆', ids, 'zh');
  const first = ELITE_AFFIXES[0].name.zh;
  const second = ELITE_AFFIXES[1].name.zh;
  assert.ok(out.includes(`[${first}]`), 'first affix shown');
  assert.ok(!out.includes(second), 'second affix suppressed');
});

test('formatVol1EliteNameplate — 无词缀 / 未知词缀 id 降级为裸 ★ 名', () => {
  assert.equal(formatVol1EliteNameplate('苔藓史莱姆', [], 'zh'), '★ 苔藓史莱姆');
  assert.equal(formatVol1EliteNameplate('Moss Slime', ['affix_unknown_xyz'], 'en'), '★ Moss Slime');
  assert.equal(formatVol1EliteNameplate('苔藓史莱姆', undefined, 'zh'), '★ 苔藓史莱姆');
});

test('render.drawEliteNameplate — 黑描边 + 紧凑字号契约（清晰不遮挡）', () => {
  const body = methodBody(RENDER_SRC, 'export function drawEliteNameplate(');
  assert.ok(body.includes("strokeStyle = 'rgba(0,0,0,0.85)'"), 'black outline stroke');
  assert.ok(body.includes('strokeText'), 'outline pass before fill');
  assert.ok(body.includes("'600 10px"), 'compact 10px font');
  assert.ok(body.includes('rgba(0,0,0,0.55)'), 'dark backing plate');
});

test('红线：vol-1 精英走 formatVol1EliteNameplate，卷二/卷三 spawnElite 保持旧 eliteNameplate', () => {
  const vol1Body = methodBody(ENGINE_SRC, 'private spawnVol1Mob(');
  assert.ok(vol1Body.includes('formatVol1EliteNameplate('), 'vol-1 mobId elites use the bilingual formatter');
  assert.ok(!vol1Body.includes('eliteNameplate('), 'vol-1 path must not call the legacy formatter');
  const legacyBody = methodBody(ENGINE_SRC, 'private spawnElite(');
  assert.ok(legacyBody.includes('eliteNameplate('), 'legacy elite path (vol-2/3 + classic) untouched');
});

/* ============ (2) bestiary:discovered 仅首杀发射且计数准确 ============ */

test('tickBestiaryKill — 首杀发射一次且 discoveredCount=1', () => {
  const mob = VOL1_MOBS[0].id;
  const t = tickBestiaryKill(undefined, mob, VOL1_MOBS.length);
  assert.deepEqual(t.discovered, { mobId: mob, discoveredCount: 1, total: VOL1_MOBS.length });
  assert.equal(t.kills[mob], 1);
});

test('tickBestiaryKill — 二杀沉默（同种怪绝不重复发射）且计数累加', () => {
  const mob = VOL1_MOBS[0].id;
  const t1 = tickBestiaryKill(undefined, mob, VOL1_MOBS.length);
  const t2 = tickBestiaryKill(t1.kills, mob, VOL1_MOBS.length);
  assert.equal(t2.discovered, null, 'second kill of the same mob is silent');
  assert.equal(t2.kills[mob], 2);
  const t3 = tickBestiaryKill(t2.kills, mob, VOL1_MOBS.length);
  assert.equal(t3.discovered, null);
  assert.equal(t3.kills[mob], 3);
});

test('tickBestiaryKill — 计数准确：逐怪推进 1→2→…；旧档已有计数不发射', () => {
  const [a, b] = [VOL1_MOBS[0].id, VOL1_MOBS[4].id];
  const t1 = tickBestiaryKill({}, a, VOL1_MOBS.length);
  assert.equal(t1.discovered?.discoveredCount, 1);
  const t2 = tickBestiaryKill(t1.kills, b, VOL1_MOBS.length);
  assert.deepEqual(t2.discovered, { mobId: b, discoveredCount: 2, total: VOL1_MOBS.length });
  // 存档已记录 count≥1 的怪（非本次首杀）不发射
  const t4 = tickBestiaryKill({ [a]: 7 }, a, VOL1_MOBS.length);
  assert.equal(t4.discovered, null);
  assert.equal(t4.kills[a], 8);
});

test('tickBestiaryKill — 未知 mobId 忽略（与 meta 持久化同守卫）', () => {
  const prev = { [VOL1_MOBS[0].id]: 1 };
  const t = tickBestiaryKill(prev, 'junk_not_a_mob', VOL1_MOBS.length);
  assert.equal(t.discovered, null);
  assert.deepEqual(t.kills, prev);
});

test('engine.killEnemy — 源码契约：tickBestiaryKill + 仅 discovered 非空时 emit', () => {
  const body = methodBody(ENGINE_SRC, 'private killEnemy(');
  assert.ok(body.includes('tickBestiaryKill('), 'killEnemy routes through the pure tick');
  assert.ok(body.includes("gameBus.emit('bestiary:discovered'"), 'discovery event emitted');
  assert.ok(body.includes('if (tick.discovered)'), 'emit is gated on the one-shot discovery payload');
  assert.ok(body.includes('VOL1_MOBS.length'), 'total = 90 from the vol-1 registry');
});

test('gameBus — bestiary:discovered 类型注册 + 回路（on→emit→off）', () => {
  assert.ok(
    BUS_SRC.includes("'bestiary:discovered': { mobId: string; discoveredCount: number; total: number }"),
    'typed event declared in GameEventMap',
  );
  const seen: { mobId: string; discoveredCount: number; total: number }[] = [];
  const off = gameBus.on('bestiary:discovered', (p) => seen.push(p));
  gameBus.emit('bestiary:discovered', { mobId: 'smoke', discoveredCount: 1, total: 90 });
  off();
  gameBus.emit('bestiary:discovered', { mobId: 'after_off', discoveredCount: 2, total: 90 });
  assert.deepEqual(seen, [{ mobId: 'smoke', discoveredCount: 1, total: 90 }]);
});

test('BestiaryToast — 订阅 bestiary:discovered，2.6s 非阻塞，卸载清理，与成就 Toast 错开', () => {
  assert.ok(TOAST_SRC.includes("gameBus.on('bestiary:discovered'"), 'subscribes to the bus');
  assert.ok(TOAST_SRC.includes('BANNER_MS = 2600'), '2.6s micro-toast');
  assert.ok(TOAST_SRC.includes('pointer-events-none'), 'never blocks input');
  assert.ok(TOAST_SRC.includes('top-44 right-4'), 'staggered below the achievement column (top-14)');
  assert.ok(TOAST_SRC.includes('off()'), 'unsubscribes on unmount');
  assert.ok(TOAST_SRC.includes('clearTimeout'), 'clears the pending timer on unmount');
  assert.ok(TOAST_SRC.includes('queueRef'), 'FIFO queue for bursts');
  assert.ok(TOAST_SRC.includes('已发现'), 'zh progress label');
  assert.ok(APP_SRC.includes('<BestiaryToast lang={lang} />'), 'App mounts the toast');
});

/* ============ (3) 16 种 Vol1BehaviorId 音效映射无遗漏 ============ */

test('MOB_ATTACK_SOUNDS — 全部 16 种行为均映射、无遗漏、无未知键', () => {
  assert.equal(Object.keys(MOB_ATTACK_SOUNDS).length, 16, 'exactly 16 behaviors mapped');
  for (const b of ALL_BEHAVIORS) {
    const cat = MOB_ATTACK_SOUNDS[b];
    assert.ok(cat, `behavior ${b} must map to a sound category`);
    assert.ok(
      (MOB_ATTACK_SOUND_CATEGORIES as readonly string[]).includes(cat),
      `${b} → ${cat} must be a legal category`,
    );
  }
  assert.deepEqual(Object.keys(MOB_ATTACK_SOUNDS).sort(), ALL_BEHAVIORS.slice().sort(), 'no unknown behavior keys');
});

test('MOB_ATTACK_SOUNDS — 声学分类分工鲜明（狙击/回旋/瞬移/召唤增益/弹幕各自成类）', () => {
  assert.equal(MOB_ATTACK_SOUNDS.sniper_line, 'sniper_beam');
  assert.equal(MOB_ATTACK_SOUNDS.boomerang_axe, 'boomerang_whirl');
  assert.equal(MOB_ATTACK_SOUNDS.ring_8, 'ring_nova');
  assert.equal(MOB_ATTACK_SOUNDS.blink_backstab, 'blink_snap');
  assert.equal(MOB_ATTACK_SOUNDS.wall_charge, 'melee_charge');
  assert.equal(MOB_ATTACK_SOUNDS.slash_rush, 'melee_charge');
  assert.equal(MOB_ATTACK_SOUNDS.shield_bash, 'melee_charge');
  assert.equal(MOB_ATTACK_SOUNDS.summon_adds, 'rune_summon');
  assert.equal(MOB_ATTACK_SOUNDS.support_buff, 'rune_buff');
  assert.equal(MOB_ATTACK_SOUNDS.suicide_burst, 'burst_blast');
  assert.equal(MOB_ATTACK_SOUNDS.cross_turret, 'turret_pulse');
  assert.equal(MOB_ATTACK_SOUNDS.lob_pool, 'lob_throw');
  assert.equal(MOB_ATTACK_SOUNDS.spread_3, 'spread_shot');
  assert.equal(MOB_ATTACK_SOUNDS.cone_spray, 'cone_spray');
  assert.equal(MOB_ATTACK_SOUNDS.spiral_volley, 'spiral_weave');
  assert.equal(MOB_ATTACK_SOUNDS.homing_arc, 'homing_whine');
});

test('audio.mobAttack — 16 行为无头烟雾不抛错（节点环境静默安全）', () => {
  for (const b of ALL_BEHAVIORS) {
    assert.doesNotThrow(() => audio.mobAttack(b), `mobAttack(${b}) must no-op safely without AudioContext`);
  }
});

test('mobAttackGapOk — ≥75ms 节流边界（74 拒 / 75 过 / 首次必过）', () => {
  assert.equal(MOB_ATTACK_MIN_GAP_MS, 75);
  assert.equal(mobAttackGapOk(1000, 926), false, '74ms gap rejected');
  assert.equal(mobAttackGapOk(1000, 925), true, 'exactly 75ms gap allowed');
  assert.equal(mobAttackGapOk(1000, 900), true, 'larger gap allowed');
  assert.equal(mobAttackGapOk(1000, -Infinity), true, 'first call always plays');
});

test('engine.executeVol1MobAttack — 源码契约：释放瞬间接入 audio.mobAttack', () => {
  const body = methodBody(ENGINE_SRC, 'private executeVol1MobAttack(');
  assert.ok(body.includes('audio.mobAttack(beh)'), 'vol-1 attack release plays the behavior sfx');
});

/* ============ (4) 死亡结算面板防误触 ============ */

test('summaryGuard — 误触风险键：Space / Enter / NumpadEnter', () => {
  assert.ok(isMistouchRiskKey('Space'));
  assert.ok(isMistouchRiskKey('Enter'));
  assert.ok(isMistouchRiskKey('NumpadEnter'));
  assert.equal(isMistouchRiskKey('space'), false, 'case-sensitive event.code');
  assert.equal(isMistouchRiskKey('KeyW'), false);
  assert.equal(isMistouchRiskKey('ArrowUp'), false);
  assert.equal(isMistouchRiskKey('F11'), false);
  assert.equal(isMistouchRiskKey(''), false);
});

test('summaryGuard — 350ms 宽限窗边界（349 活跃 / 350 关闭 / 负值不误伤）', () => {
  assert.equal(SUMMARY_KEY_GUARD_MS, 350);
  assert.equal(isSummaryGuardActive(0), true);
  assert.equal(isSummaryGuardActive(349), true);
  assert.equal(isSummaryGuardActive(350), false);
  assert.equal(isSummaryGuardActive(4000), false);
  assert.equal(isSummaryGuardActive(-1), false, 'clock skew must not extend the guard');
});

test('summaryGuard — 吞键组合：窗内风险键吞，窗外/非风险键放行', () => {
  assert.equal(shouldSwallowSummaryKey('Space', 100), true, 'held dash Space swallowed');
  assert.equal(shouldSwallowSummaryKey('Enter', 349), true);
  assert.equal(shouldSwallowSummaryKey('NumpadEnter', 0), true);
  assert.equal(shouldSwallowSummaryKey('Space', 350), false, 'deliberate press after the window works');
  assert.equal(shouldSwallowSummaryKey('KeyW', 100), false, 'movement/nav keys pass through');
});

test('RunSummaryModal + App — 挂载抹焦点 + keydown/keyup capture 吞键 + onRunEnd blur', () => {
  // RunSummaryModal mounts the guard
  const guardStart = OVERLAYS_SRC.indexOf('(document.activeElement as HTMLElement | null)?.blur?.();');
  assert.ok(guardStart >= 0, 'summary panel blurs residual button focus on mount');
  const guardBlock = OVERLAYS_SRC.slice(guardStart, guardStart + 900);
  assert.ok(guardBlock.includes("window.addEventListener('keydown', swallow, true)"), 'capture-phase keydown swallow');
  assert.ok(guardBlock.includes("window.addEventListener('keyup', swallow, true)"), 'capture-phase keyup swallow (button click on release)');
  assert.ok(guardBlock.includes('shouldSwallowSummaryKey(e.code'), 'pure guard decides');
  assert.ok(guardBlock.includes("removeEventListener('keydown', swallow, true)"), 'cleanup on unmount');
  assert.ok(guardBlock.includes("removeEventListener('keyup', swallow, true)"), 'cleanup on unmount');
  // App clears focus at the death transition itself
  assert.ok(
    APP_SRC.includes('blurActiveElement(); // V1-Combat-Juice: 结算面板拒收残留按钮焦点'),
    'onRunEnd blurs activeElement before GAME_OVER renders',
  );
});
