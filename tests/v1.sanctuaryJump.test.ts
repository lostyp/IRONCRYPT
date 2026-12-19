/**
 * IRONCRYPT — V1-hotfix「圣所跳回」回归单测（老板试玩 P0：游戏中经常直接
 * 跳回圣殿大厅）。
 *
 * 覆盖 bigger 派单验收要求的 3 条核心不变式：
 *   1. 残留战役状态清零 —— enterHub / enterTitleMenu / resetRunWiringState
 *      强制清 campaignAct/campaignSegment/campaignBossKey/hiddenBossFight，
 *      且 startCampaignAct 必须先 reset 再武装新战役（顺序回归）；
 *   2. 出口门绝不误回圣所 —— routeExitDoor 纯函数：段 1/2 进下一段，
 *      只有健康战役局（act + segment 3）才许 completeCampaignAct；
 *      act 残留但 segment 缺失 / act=null 残留 segment=3 等异常一律走
 *      普通地牢路径（行为级 + engine.ts 源码契约）；
 *   3. run:started / bossrush:started 同步 PLAYING —— startNewRun 发
 *      run:started（engine 源码契约 + gameBus 行为回路），App 两个监听
 *      都写 lastActiveScreenRef + setScreen('PLAYING') + 关全部弹窗；
 *      另覆盖 Space/Enter keyup preventDefault 与 HUD 按钮防焦点残留
 *      （DOM 误点返回大厅/暂停的两条防线）。
 *
 * 引擎本体依赖 canvas/DOM（无既有单测实例化 GameEngine），状态清零与
 * React 同步按仓库既有惯例用源码契约测试（readFileSync + 有界正则，
 * 同 buildValidation.test.ts / m5b.polish.test.ts）；路由决策用纯函数
 * 行为级断言。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TypedEventBus, GameEventMap } from '../src/game/events/gameBus';
import { routeExitDoor } from '../src/game/campaign/actMachine';

const ENGINE_SRC = readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');
const APP_SRC = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const HUD_SRC = readFileSync(new URL('../src/components/GameHud.tsx', import.meta.url), 'utf8');
const BUS_SRC = readFileSync(new URL('../src/game/events/gameBus.ts', import.meta.url), 'utf8');

/* ---------------- helpers：源码契约切片 ---------------- */

/** Slice a class-method body (signature line → its 2-space closing brace). */
function methodBody(src: string, signature: string): string {
  const start = src.indexOf(signature);
  assert.ok(start >= 0, `source contract: "${signature}" not found`);
  const end = src.indexOf('\n  }', start);
  assert.ok(end > start, `source contract: "${signature}" closing brace not found`);
  return src.slice(start, end);
}

/** Slice an App.tsx useCallback handler body (const … = useCallback( → close). */
function appHandler(name: string): string {
  const start = APP_SRC.indexOf(`const ${name} = useCallback(`);
  assert.ok(start >= 0, `App contract: handler ${name} missing`);
  const end = APP_SRC.indexOf('\n  }, [', start);
  assert.ok(end > start, `App contract: handler ${name} closing not found`);
  return APP_SRC.slice(start, end);
}

/* ============ 不变式 1：残留战役状态清零 ============ */

test('resetRunWiringState — campaign wiring (act/segment/bossKey/hiddenBossFight) cleared FIRST', () => {
  const body = methodBody(ENGINE_SRC, 'private resetRunWiringState(');
  for (const field of ['campaignAct', 'campaignSegment', 'campaignBossKey', 'hiddenBossFight']) {
    assert.ok(body.includes(`this.${field} = null;`), `resetRunWiringState must clear ${field}`);
  }
  // 清零必须发生在其余接线状态之前（最先执行，语义上的硬边界）。
  const firstClear = body.indexOf('this.campaignAct = null;');
  const shrine = body.indexOf('this.shrineAnswered.clear();');
  assert.ok(firstClear >= 0 && shrine > firstClear, 'campaign clears come before the rest of the wiring reset');
});

test('enterHub / enterTitleMenu — force-clear residual campaign wiring', () => {
  for (const sig of ['public enterHub()', 'public enterTitleMenu()']) {
    const body = methodBody(ENGINE_SRC, sig);
    for (const field of ['campaignAct', 'campaignSegment', 'campaignBossKey', 'hiddenBossFight']) {
      assert.ok(body.includes(`this.${field} = null;`), `${sig} must clear ${field}`);
    }
  }
});

test('startCampaignAct — resetRunWiringState runs BEFORE arming the new act (ordering invariant)', () => {
  const body = methodBody(ENGINE_SRC, 'public startCampaignAct(');
  const resetPos = body.indexOf('this.resetRunWiringState()');
  const actPos = body.indexOf('this.campaignAct = act;');
  const bossKeyPos = body.indexOf('this.campaignBossKey =');
  assert.ok(resetPos >= 0, 'startCampaignAct must call resetRunWiringState');
  assert.ok(actPos > resetPos, 'reset must run BEFORE campaignAct = act (else the new act gets wiped)');
  assert.ok(bossKeyPos > resetPos, 'reset must run BEFORE campaignBossKey is armed');
});

/* ============ 不变式 2：段 1/2 出口门绝不回圣所 ============ */

test('routeExitDoor — healthy campaign: segment 1/2 → next segment; segment 3 → act clear', () => {
  assert.deepEqual(routeExitDoor(1, 1, 0, 12), { kind: 'campaign_next_segment', next: 2 });
  assert.deepEqual(routeExitDoor(3, 2, 4, 12), { kind: 'campaign_next_segment', next: 3 });
  assert.deepEqual(routeExitDoor(10, 3, 8, 12), { kind: 'campaign_complete_act' });
});

test('routeExitDoor — corrupted/stale wiring NEVER completes the act (the hub-kick bug)', () => {
  // 残留战役态漏进普通地牢局：act 有值但 segment 缺失 → 绝不 completeCampaignAct。
  assert.equal(routeExitDoor(7, null, 0, 12).kind, 'dungeon_next_floor');
  // 反向残留：act 已清零但 segment=3 还在 → 绝不 completeCampaignAct。
  assert.equal(routeExitDoor(null, 3, 0, 12).kind, 'dungeon_next_floor');
  // 双残留但不成套（act=null, segment=1/2）→ 同样走普通路径。
  assert.equal(routeExitDoor(null, 1, 0, 12).kind, 'dungeon_next_floor');
  assert.equal(routeExitDoor(null, 2, 0, 12).kind, 'dungeon_next_floor');
  // 普通地牢局正常路径保持不变：中途 → next_floor；最后一层 → finish_run。
  assert.equal(routeExitDoor(null, null, 0, 12).kind, 'dungeon_next_floor');
  assert.equal(routeExitDoor(null, null, 11, 12).kind, 'dungeon_finish_run');
});

test('engine next_floor door — routed through routeExitDoor, completeCampaignAct only on the guarded branch', () => {
  const body = methodBody(ENGINE_SRC, "if (prop.interactAction === 'next_floor')");
  assert.ok(body.includes('routeExitDoor(this.campaignAct, this.campaignSegment'), 'door decision must use the pure routeExitDoor seam');
  assert.ok(body.includes("route.kind === 'campaign_complete_act'"), 'complete act is only reachable via the guarded route kind');
  assert.ok(body.includes('this.completeCampaignAct()'), 'guarded branch calls completeCampaignAct');
  assert.ok(body.includes('route.kind === \'campaign_next_segment\''), 'segment 1/2 advance to the next segment');
});

/* ============ 不变式 3：run:started / bossrush:started 同步 PLAYING ============ */

test('gameBus — run:started typed round-trip (headless emit/on)', () => {
  const bus = new TypedEventBus<GameEventMap>();
  const seen: string[] = [];
  bus.on('run:started', (p) => seen.push(p.mode));
  bus.emit('run:started', { mode: 'dungeon' });
  assert.deepEqual(seen, ['dungeon']);
  assert.match(BUS_SRC, /'run:started': \{ mode: string \};/);
});

test('engine startNewRun — emits run:started { mode: dungeon } on every fresh run', () => {
  const body = methodBody(ENGINE_SRC, 'public startNewRun(');
  assert.match(body, /gameBus\.emit\('run:started', \{ mode: 'dungeon' \}\);/);
});

function assertsPlayingSync(eventName: string): void {
  const marker = `gameBus.on('${eventName}', () => {`;
  const start = APP_SRC.indexOf(marker);
  assert.ok(start >= 0, `App contract: ${eventName} listener missing`);
  const end = APP_SRC.indexOf('});', start);
  const body = APP_SRC.slice(start, end);
  // 顺序断言：先落 lastActiveScreenRef，再切 PLAYING，再关全部弹窗。
  const seq = [
    "lastActiveScreenRef.current = 'PLAYING';",
    "setScreen('PLAYING');",
    'setHubModal(null);',
    'setMapOpen(false);',
    'setCampaignSelectOpen(false);',
  ];
  let pos = 0;
  for (const line of seq) {
    const idx = body.indexOf(line, pos);
    assert.ok(idx >= 0, `App ${eventName} listener must contain ${line} in order`);
    pos = idx + line.length;
  }
}

test('App run:started listener — syncs PLAYING screen + lastActiveScreenRef + closes overlays', () => {
  assertsPlayingSync('run:started');
});

test('App bossrush:started listener — also updates lastActiveScreenRef (was missing → resume fell back to HUB)', () => {
  assertsPlayingSync('bossrush:started');
});

test('App cleanup — unsubRun unsubscribed alongside unsubRush (no listener leak)', () => {
  assert.match(APP_SRC, /unsubRush\(\);\s*unsubRun\(\);/);
});

/* ============ 防线 2：DOM 残留焦点 + Space keyup 误触 ============ */

test('engine handleKeyUp — Space/Enter keyup preventDefault while PLAYING unpaused', () => {
  const body = methodBody(ENGINE_SRC, 'private handleKeyUp(');
  assert.match(
    body,
    /if \(this\.mode === 'PLAYING' && !this\.isPaused && \(e\.code === 'Space' \|\| e\.code === 'Enter'\)\) \{\s*e\.preventDefault\(\);/,
    'keyup of Space/Enter mid-combat must not click the last-focused button',
  );
});

const BLUR_HANDLERS = [
  'handleStartRun',
  'handleStartCampaignAct',
  'handleStartDailyRun',
  'handleResume',
  'handleCloseHubModal',
  'handleInventoryClose',
  'handleCloseCampaignSelect',
];

test('App gameplay transitions — blur the residual activeElement on every return-to-play path', () => {
  for (const name of BLUR_HANDLERS) {
    assert.ok(appHandler(name).includes('blurActiveElement()'), `${name} must blur the focused element`);
  }
});

test('GameHud — container blocks mousedown focus steal on ALL HUD buttons', () => {
  assert.match(
    HUD_SRC,
    /onMouseDown=\{\(e\) => \{\s*if \(\(e\.target as HTMLElement\)\.closest\('button'\)\) e\.preventDefault\(\);/,
    'HUD container must preventDefault button mousedown so focus never lingers',
  );
});
