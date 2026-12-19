/**
 * IRONCRYPT — V1-Mystery-Board batch tests (bigger 派单 msg_4648902dc903).
 *
 * 覆盖验收四组：
 *  (1) `vol1NextObjective` 全状态流转 —— 新档 → Act01 指引 → 中段（Act03 圣所
 *      节点 / 地牢名 + Boss 名 + 附近证物线索）→ 1..10 全通关收集/复玩提示
 *      （图鉴 <90 / 证物 <6 / 誓约未挑战）→ 全收集达成文案；
 *  (2) `vol1MysteryChains` 4 条跨幕故事链 + 6 件主线关键证物 —— 空 / 部分 /
 *      全解锁三态，且断言 4 条链主旗标键真实存在于 act01..10 源码（绝不写错键名）；
 *  (3) `vol1ActBriefing` Act 01–10 均有值、本幕 9 怪图鉴计数与 bestiaryKills
 *      严格一致（脏键防御），Act 11–30 与非法值一律 null（卷一红线锁死在函数层）；
 *  (4) 第一卷全磁盘资产完整性 —— tiles vol1 act01..10（10 张）、sprites vol1
 *      act01..10（10 张）、18 件装备 + 20 把武器 + 5 消耗品 + 6 证物图标全部
 *      存在且 size > 0；
 *  (5) 5 语 i18n parity（12 个新键）+ UI 接线源码契约（App/GameHud/Overlays/
 *      CodexModal/engine getter）+ 线索板模块零卷二/卷三引用（红线）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { DEFAULT_META, WEAPONS } from '../src/game/data';
import {
  vol1NextObjective,
  vol1MysteryChains,
  vol1ActBriefing,
  vol1BestiaryDiscovered,
} from '../src/game/campaign/vol1QuestBoard';
import { VOL1_STORY_CHAINS } from '../src/game/inventory/vol1LootTable';
import {
  VOL1_KEY_ITEMS,
  VOL1_EQUIPMENT,
  VOL1_CONSUMABLES,
} from '../src/game/inventory/vol1Items';
import { VOL1_MOBS_BY_ACT, normalizeBestiaryKills } from '../src/game/entities/vol1Mobs';
import { ACT_BUNDLES_BY_ACT } from '../src/game/story/acts';
import { VOL1_DUNGEON_THEMES } from '../src/game/world/vol1DungeonThemes';
import { t, translationKeyParity, type LanguageCode } from '../src/game/i18n';
import type { MetaProgress } from '../src/game/types';

const QUESTBOARD_SRC = readFileSync(new URL('../src/game/campaign/vol1QuestBoard.ts', import.meta.url), 'utf8');
const APP_SRC = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const HUD_SRC = readFileSync(new URL('../src/components/GameHud.tsx', import.meta.url), 'utf8');
const OVERLAYS_SRC = readFileSync(new URL('../src/components/Overlays.tsx', import.meta.url), 'utf8');
const CODEX_SRC = readFileSync(new URL('../src/components/CodexModal.tsx', import.meta.url), 'utf8');
const CAMPAIGN_SELECT_SRC = readFileSync(new URL('../src/components/CampaignSelectModal.tsx', import.meta.url), 'utf8');
const ENGINE_SRC = readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');

/** act01..act10 源码拼接（旗标键真实性断言用）。 */
const ACTS_01_10_SRC = Array.from({ length: 10 }, (_, i) =>
  readFileSync(new URL(`../src/game/story/acts/act${String(i + 1).padStart(2, '0')}.ts`, import.meta.url), 'utf8'),
).join('\n');

const PUBLIC_ROOT = new URL('../public/', import.meta.url);

function freshMeta(): MetaProgress {
  return structuredClone(DEFAULT_META);
}

/* ------------------------------------------------------------------ */
/* (1) vol1NextObjective — 全状态流转                                   */
/* ------------------------------------------------------------------ */

test('objective: fresh save points to Act 01 with the weeping-statue hint', () => {
  const obj = vol1NextObjective(freshMeta());
  assert.equal(obj.act, 1);
  assert.deepEqual(obj.progress, { cleared: 0, total: 10, keyItems: 0, totalKeyItems: 6 });
  assert.ok(obj.title.zh.includes('第 1 幕'));
  assert.ok(obj.title.en.includes('Act 01'));
  assert.ok(obj.hint.zh.includes('落泪'), `zh hint should tease the weeping statue: ${obj.hint.zh}`);
  assert.ok(/weeping/i.test(obj.hint.en), `en hint should tease the weeping statue: ${obj.hint.en}`);
});

test('objective: mid-progress targets the smallest uncleared act with theme + boss name', () => {
  const meta = freshMeta();
  meta.clearedActs = [1, 2];
  const obj = vol1NextObjective(meta);
  assert.equal(obj.act, 3);
  assert.equal(obj.progress.cleared, 2);
  assert.ok(obj.title.zh.includes(VOL1_DUNGEON_THEMES[3].titleZh));
  assert.ok(obj.title.en.includes(VOL1_DUNGEON_THEMES[3].titleEn));
  // 本幕 Boss 名（act03 = 凿名者·无名之影 / The Nameless Shade）进提示。
  const boss = ACT_BUNDLES_BY_ACT[3].boss;
  assert.ok(boss, 'act03 bundle must declare a boss');
  assert.ok(obj.hint.zh.includes(boss.name.zh));
  assert.ok(obj.hint.en.includes(boss.name.en));
  // Act 03 有未拿证物（key_nameless_ledger actSource=3）→ 附近证物一句提示。
  assert.ok(obj.hint.zh.includes('证物'), `zh hint should tease nearby evidence: ${obj.hint.zh}`);
});

test('objective: clearedActs outside 1..10 never leak into vol-1 progress', () => {
  const meta = freshMeta();
  meta.clearedActs = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  const obj = vol1NextObjective(meta);
  assert.equal(obj.progress.cleared, 0, 'vol-2/3 clears must not count (红线)');
  assert.equal(obj.act, 1);
});

test('objective: all ten acts cleared → completion title + collection goals', () => {
  const meta = freshMeta();
  meta.clearedActs = Array.from({ length: 10 }, (_, i) => i + 1);
  const obj = vol1NextObjective(meta);
  assert.equal(obj.act, null);
  assert.ok(obj.title.zh.includes('通关'));
  assert.ok(obj.title.en.includes('Complete'));
  // 默认档三项目标全未满足。
  assert.ok(obj.hint.zh.includes('图鉴'));
  assert.ok(obj.hint.zh.includes('证物'));
  assert.ok(obj.hint.zh.includes('誓约'));
  assert.ok(/bestiary/i.test(obj.hint.en));
  assert.ok(/oath/i.test(obj.hint.en));
});

test('objective: full collection (90 bestiary + 6 evidence + oath) → full-clear copy', () => {
  const meta = freshMeta();
  meta.clearedActs = Array.from({ length: 10 }, (_, i) => i + 1);
  meta.inventory.keyItems = VOL1_KEY_ITEMS.map((k) => k.id);
  meta.oathLevel = 3;
  const kills: Record<string, number> = {};
  for (const mob of Object.values(VOL1_MOBS_BY_ACT).flat()) kills[mob.id] = 1;
  meta.bestiaryKills = kills;
  assert.equal(vol1BestiaryDiscovered(meta), 90);
  const obj = vol1NextObjective(meta);
  assert.equal(obj.progress.keyItems, 6);
  assert.ok(obj.hint.zh.includes('全收集'), `zh hint: ${obj.hint.zh}`);
  assert.ok(/Full clear/i.test(obj.hint.en), `en hint: ${obj.hint.en}`);
});

/* ------------------------------------------------------------------ */
/* (2) vol1MysteryChains — 4 链 + 6 证物三态 + 旗标键真实性             */
/* ------------------------------------------------------------------ */

test('chains: exactly 4 chains registered, 6 key items tracked', () => {
  assert.equal(VOL1_STORY_CHAINS.length, 4);
  assert.equal(VOL1_KEY_ITEMS.length, 6);
  const board = vol1MysteryChains(freshMeta());
  assert.equal(board.chains.length, 4);
  assert.equal(board.keyItems.length, 6);
  assert.equal(board.chainsDiscovered, 0);
  assert.equal(board.keyItemsFound, 0);
  // 顺序与登记表一致；未发现 → 悬念暗语（双语非空）。
  for (const chain of board.chains) {
    assert.equal(chain.discovered, false);
    assert.ok(chain.hint.zh.length > 0 && chain.hint.en.length > 0);
  }
  for (const item of board.keyItems) {
    assert.equal(item.found, false);
    assert.ok(item.hint.zh.length > 0 && item.hint.en.length > 0);
  }
});

test('chains: partial unlock marks exactly the touched chain/items', () => {
  const meta = freshMeta();
  meta.storyFlags.clues = ['clue_chain_murder_warrant'];
  meta.inventory.keyItems = ['key_otto_bronze_key', 'key_nameless_ledger'];
  const board = vol1MysteryChains(meta);
  assert.equal(board.chainsDiscovered, 1);
  const murder = board.chains.find((c) => c.flag === 'clue_chain_murder_warrant')!;
  assert.equal(murder.discovered, true);
  assert.equal(murder.actsVisited, 0, 'no acts cleared → visited 0');
  assert.equal(board.keyItemsFound, 2);
  assert.deepEqual(board.keyItems.filter((k) => k.found).map((k) => k.id), [
    'key_otto_bronze_key',
    'key_nameless_ledger',
  ]);
});

test('chains: full unlock → 4/4 chains, 6/6 evidence, reveal copy replaces teasers', () => {
  const meta = freshMeta();
  meta.storyFlags.clues = VOL1_STORY_CHAINS.map((c) => c.flag);
  meta.inventory.keyItems = VOL1_KEY_ITEMS.map((k) => k.id);
  meta.clearedActs = Array.from({ length: 10 }, (_, i) => i + 1);
  const board = vol1MysteryChains(meta);
  assert.equal(board.chainsDiscovered, 4);
  assert.equal(board.keyItemsFound, 6);
  for (const chain of board.chains) {
    assert.equal(chain.actsVisited, chain.acts.length);
    assert.ok(!chain.hint.zh.includes('？'), 'discovered chains show reveals, not teasers');
  }
  for (const item of board.keyItems) assert.ok(item.hint.zh.length > 0);
});

test('chains: every chain flag key REALLY exists in act01..10 sources (no invented keys)', () => {
  for (const chain of VOL1_STORY_CHAINS) {
    assert.ok(
      ACTS_01_10_SRC.includes(chain.flag),
      `chain flag "${chain.flag}" must be written by an act01..10 event set`,
    );
    for (const act of chain.acts) assert.ok(act >= 1 && act <= 10, 'chain acts stay inside vol 1');
  }
  // 证物的 storyFlagKey 同样必须落 act01..10 或引擎约定（key_*/clue_* 袋）。
  for (const item of VOL1_KEY_ITEMS) {
    assert.ok(/^clue_|^key_/.test(item.storyFlagKey), `evidence flag convention: ${item.storyFlagKey}`);
  }
});

test('chains: stale save shapes never throw (missing clues / keyItems / clearedActs)', () => {
  const meta = freshMeta() as unknown as Record<string, unknown>;
  delete meta.storyFlags;
  delete meta.inventory;
  delete meta.clearedActs;
  const obj = vol1NextObjective(meta as unknown as MetaProgress);
  const board = vol1MysteryChains(meta as unknown as MetaProgress);
  assert.equal(obj.progress.cleared, 0);
  assert.equal(board.chainsDiscovered, 0);
  assert.equal(board.keyItemsFound, 0);
  // 未知证物 id 不计数。
  const meta2 = freshMeta();
  meta2.inventory.keyItems = ['key_fake_item', 'key_otto_bronze_key'];
  assert.equal(vol1MysteryChains(meta2).keyItemsFound, 1);
});

/* ------------------------------------------------------------------ */
/* (3) vol1ActBriefing — Act 01–10 有值 / 11–30 null / 计数严格一致      */
/* ------------------------------------------------------------------ */

test('briefing: every act 1..10 gets a briefing with 9-mob bestiary + boss + theme', () => {
  const meta = freshMeta();
  for (let act = 1; act <= 10; act++) {
    const b = vol1ActBriefing(act, 1, meta);
    assert.ok(b, `act ${act} must have a briefing`);
    assert.equal(b.act, act);
    assert.equal(b.segmentTotal, 3);
    assert.equal(b.bestiary.total, 9);
    assert.equal(b.bestiary.discovered, 0);
    assert.equal(b.dungeonTitle.zh, VOL1_DUNGEON_THEMES[act].titleZh);
    assert.equal(b.dungeonTitle.en, VOL1_DUNGEON_THEMES[act].titleEn);
    const boss = ACT_BUNDLES_BY_ACT[act].boss;
    assert.ok(boss, `act ${act} bundle must declare a boss`);
    assert.equal(b.bossName.zh, boss.name.zh);
    assert.equal(b.bossName.en, boss.name.en);
    assert.ok(b.bossTip.zh.length > 0 && b.bossTip.en.length > 0);
  }
});

test('briefing: per-act discovered count matches bestiaryKills exactly (dirty keys dropped)', () => {
  const meta = freshMeta();
  const act5Mobs = VOL1_MOBS_BY_ACT[5];
  const kills: Record<string, number> = {};
  for (const mob of act5Mobs.slice(0, 3)) kills[mob.id] = 2;
  kills.m99_not_a_mob = 7; // 脏键 → normalizeBestiaryKills 丢弃
  meta.bestiaryKills = kills;
  assert.equal(Object.keys(normalizeBestiaryKills(meta.bestiaryKills)).length, 3);
  assert.equal(vol1ActBriefing(5, 2, meta)!.bestiary.discovered, 3);
  assert.equal(vol1ActBriefing(1, 1, meta)!.bestiary.discovered, 0);
  assert.equal(vol1ActBriefing(6, 3, meta)!.bestiary.discovered, 0);
});

test('briefing: vol-2/3 acts and garbage input return null (vol-1 red line)', () => {
  const meta = freshMeta();
  for (let act = 11; act <= 30; act++) {
    assert.equal(vol1ActBriefing(act, 1, meta), null, `act ${act} must be null`);
  }
  assert.equal(vol1ActBriefing(0, 1, meta), null);
  assert.equal(vol1ActBriefing(-1, 1, meta), null);
  assert.equal(vol1ActBriefing(31, 1, meta), null);
  assert.equal(vol1ActBriefing(Number.NaN, 1, meta), null);
  assert.equal(vol1ActBriefing(3, 0, meta), null);
  assert.equal(vol1ActBriefing(3, 4, meta), null);
});

/* ------------------------------------------------------------------ */
/* (4) 第一卷全磁盘资产完整性锁死                                       */
/* ------------------------------------------------------------------ */

test('assets: 10 vol-1 tilesets + 10 mob sheets exist on disk with size > 0', () => {
  for (let act = 1; act <= 10; act++) {
    const nn = String(act).padStart(2, '0');
    const tiles = new URL(`assets/tiles/vol1/act${nn}_tiles.png`, PUBLIC_ROOT);
    const mobs = new URL(`assets/sprites/vol1/act${nn}_mobs.png`, PUBLIC_ROOT);
    assert.ok(existsSync(tiles), `missing ${tiles.pathname}`);
    assert.ok(existsSync(mobs), `missing ${mobs.pathname}`);
    assert.ok(statSync(tiles).size > 0, `empty tileset ${nn}`);
    assert.ok(statSync(mobs).size > 0, `empty mob sheet ${nn}`);
    // 主题登记表的 tilesetPath 与磁盘一致。
    const theme = VOL1_DUNGEON_THEMES[act];
    assert.ok(existsSync(new URL(theme.tilesetPath, PUBLIC_ROOT)), `theme tilesetPath drift: ${theme.tilesetPath}`);
  }
});

test('assets: 18 equipment icons exist on disk with size > 0', () => {
  assert.equal(VOL1_EQUIPMENT.length, 18);
  for (const eq of VOL1_EQUIPMENT) {
    assert.ok(eq.iconKey, `equipment ${eq.id} must declare iconKey`);
    const p = new URL(`assets/icons/inventory/${eq.iconKey}.png`, PUBLIC_ROOT);
    assert.ok(existsSync(p), `missing icon for ${eq.id}: ${eq.iconKey}.png`);
    assert.ok(statSync(p).size > 0, `empty icon ${eq.iconKey}.png`);
  }
});

test('assets: 20 weapon icons exist on disk with size > 0', () => {
  assert.equal(WEAPONS.length, 20);
  for (const w of WEAPONS) {
    const p = new URL(`assets/icons/inventory/wpn_${w.id}.png`, PUBLIC_ROOT);
    assert.ok(existsSync(p), `missing icon wpn_${w.id}.png`);
    assert.ok(statSync(p).size > 0, `empty icon wpn_${w.id}.png`);
  }
});

test('assets: 5 consumable + 6 key-evidence icons exist on disk with size > 0', () => {
  assert.equal(VOL1_CONSUMABLES.length, 5);
  for (const c of VOL1_CONSUMABLES) {
    const p = new URL(`assets/icons/inventory/${c.id}.png`, PUBLIC_ROOT);
    assert.ok(existsSync(p), `missing icon ${c.id}.png`);
    assert.ok(statSync(p).size > 0, `empty icon ${c.id}.png`);
  }
  for (const k of VOL1_KEY_ITEMS) {
    const p = new URL(`assets/icons/inventory/${k.id}.png`, PUBLIC_ROOT);
    assert.ok(existsSync(p), `missing icon ${k.id}.png`);
    assert.ok(statSync(p).size > 0, `empty icon ${k.id}.png`);
  }
});

test('assets: the inventory icon folder holds exactly the 49 tracked vol-1 files', () => {
  const files = readdirSync(new URL('assets/icons/inventory/', PUBLIC_ROOT)).filter((f) => f.endsWith('.png'));
  assert.equal(files.length, 49, `icons/inventory should hold 18 eq + 20 wpn + 5 cons + 6 key = 49, got ${files.length}`);
});

/* ------------------------------------------------------------------ */
/* (5) i18n parity + UI 接线契约 + 卷一红线                            */
/* ------------------------------------------------------------------ */

const NEW_I18N_KEYS = [
  'codex.mystery.title',
  'codex.mystery.chains',
  'codex.mystery.keyItems',
  'codex.mystery.discovered',
  'codex.mystery.undiscovered',
  'codex.mystery.acts',
  'codex.mystery.keyFound',
  'codex.mystery.keyMissing',
  'hud.vol1Guide',
  'campaign.vol1Guide',
  'map.actBriefing',
  'map.actBestiary',
];

test('i18n: 12 new keys translated in all 5 languages (parity + non-key values)', () => {
  // translationKeyParity returns each language's MISSING key list — all must be empty.
  const missing = translationKeyParity();
  const nonEn: LanguageCode[] = ['zh', 'ja', 'ko', 'es'];
  for (const lang of nonEn) {
    assert.deepEqual(missing[lang], [], `${lang} missing keys: ${missing[lang]?.join(', ')}`);
  }
  const langs: LanguageCode[] = ['en', ...nonEn];
  for (const key of NEW_I18N_KEYS) {
    for (const lang of langs) {
      assert.notEqual(t(key as never, lang), key, `${key} untranslated in ${lang}`);
    }
  }
});

test('wiring: App drives guide bars + map briefing from the pure module', () => {
  assert.ok(APP_SRC.includes('vol1NextObjective'), 'App must call vol1NextObjective');
  assert.ok(APP_SRC.includes('vol1Objective={vol1Objective}'), 'CampaignSelectModal guide bar prop');
  assert.ok(APP_SRC.includes("vol1Objective={hud.mode === 'HUB' ? vol1Objective : null}"), 'GameHud HUB guide bar prop');
  assert.ok(APP_SRC.includes('actBriefing='), 'FloorMapModal act briefing prop');
  assert.ok(APP_SRC.includes('currentCampaignSegment'), 'App reads the engine segment getter');
  assert.ok(ENGINE_SRC.includes('public get currentCampaignSegment'), 'engine exposes segment getter');
});

test('wiring: HUD / map / codex / campaign-select render the new sections', () => {
  assert.ok(HUD_SRC.includes('data-testid="vol1-objective-bar"'), 'GameHud objective bar');
  assert.ok(HUD_SRC.includes("t('hud.vol1Guide')"), 'GameHud guide label');
  assert.ok(OVERLAYS_SRC.includes('data-testid="map-act-briefing"'), 'FloorMapModal briefing bar');
  assert.ok(OVERLAYS_SRC.includes('actBriefing?: Vol1ActBriefingData | null'), 'FloorMapModal prop type');
  assert.ok(CODEX_SRC.includes('Vol1MysteryBoardSection'), 'CodexModal mystery board section');
  assert.ok(CODEX_SRC.includes('vol1MysteryChains'), 'CodexModal consumes the board module');
  assert.ok(CODEX_SRC.includes('tab === \'fragments\''), 'board lives in the archive tab');
  assert.ok(CAMPAIGN_SELECT_SRC.includes('data-testid="campaign-vol1-guide"'), 'CampaignSelectModal guide bar');
});

test('red line: the questboard module never references vol-2/3 data', () => {
  assert.ok(!/act(1[1-9]|2[0-9]|30)\b/.test(QUESTBOARD_SRC), 'no act11..act30 references');
  assert.ok(!/Vol23|vol23|bossCatalogVol23/.test(QUESTBOARD_SRC), 'no vol-2/3 catalog references');
  assert.ok(!QUESTBOARD_SRC.includes('engine'), 'zero engine dependency');
  // UI 门禁同样锁死：FloorMapModal 的简报条只在 vol1ActBriefing 非空时渲染。
  assert.ok(OVERLAYS_SRC.includes('{actBriefing && ('), 'briefing bar gated on non-null');
});
