/**
 * IRONCRYPT M5-B — 商业设置完善 + 代码分割 + 环境词条回归测试。
 *
 * 覆盖（M5-B handoff 验收项；纯逻辑 + 引擎源码镜像，零 DOM）：
 *   (1) 设置持久化 / 钳制（meta v4 `settings` 可选字段）：
 *       - normalizeSettingsFields：缺省 → 100/100/震动开；垃圾值钳制；
 *       - 部分 settings（只带 bgmVolume）→ 其余字段取默认（v4 向后兼容）；
 *       - normalizeMetaProgress 全管线收敛 + exportSaveJson→importSaveJson
 *         往返 + loadMetaProgress 落盘往返均保持。
 *   (2) 音频独立音量（game/audio）：
 *       - clampVolumePct 钳制（NaN→回退、四舍五入、越界）；channelGain 静音
 *         硬覆盖；audio 单例 set/get 往返（无头环境安全）。
 *   (3) screenShake 关闭生效（engine 源码镜像）：
 *       - settings?.screenShake !== false 缺省放行；
 *       - cutsceneFx shake 通道被 screenShakeEnabled() 门控；
 *       - render 的 shakeX/shakeY 相机偏移被同一开关归零。
 *   (4) 环境词条（world/envModifiers 纯模块 + ActFloorConfig 不变量）：
 *       - resolveEnvModifier：卷一全段 null；frost/citadel 段 2/3 才开启；
 *         flag=false 永远 null；段 1 永远 null；
 *       - VOLUME_FLOOR_CFG 不变量：卷一 envModifier 全 false，卷二/三段 2/3
 *         全 true（与 resolveEnvModifier 一一对应）；
 *       - frostSurgeAt 确定性相位机（激活期微减速 / 间歇期中性 / 循环回绕）；
 *       - emberPhaseFromTimer telegraph→burn 相位；emberZoneLayout 同 seed
 *         确定性、界内、异 seed 不同布局。
 *   (5) Act 10 → Act 11 衔接（零断点）：
 *       - actConfig(10)=catacombs 尾幕 / actConfig(11)=frost 首幕；
 *       - advanceAct 通关 Act10 → currentAct 11、maxUnlockedAct 11、
 *         clearedActs 含 10，且 3 槽遗物（heritageSlots(11)=3）原样继承；
 *       - normalizeMetaProgress 落盘链保留 3 件遗物（≤ HERITAGE_SLOTS_MAX）；
 *       - 卷二首 Boss：actBossKey(11) === ACT_BUNDLES_BY_ACT[11].boss.id ===
 *         'boss_act11_gatekeeper'，且在 bossCatalogVol23 在册（有 phases）；
 *       - 卷二生态：ACT_BUNDLES_BY_ACT[11] 幕脚本/事件齐备；
 *         engine.loadCampaignSegment 源码镜像 resolveEnvModifier 落地 +
 *         spawnEmberZones；vol1.e2e 已回归卷一，本文件补 Act10→11 链路。
 */
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { MetaProgress } from '../src/game/types';
import {
  DEFAULT_META,
  loadMetaProgress,
  normalizeMetaProgress,
  normalizeSettingsFields,
  saveMetaProgress,
} from '../src/game/data';
import { importSaveJson, setStorageProvider, type StorageProvider } from '../src/game/storage/saveStore';
import { channelGain, clampVolumePct, VOLUME_MAX } from '../src/game/audio';
import {
  EMBER_GROUND_DEF,
  emberCycleSec,
  emberPhaseFromTimer,
  emberZoneLayout,
  FROST_CHILL_DEF,
  frostSurgeAt,
  resolveEnvModifier,
} from '../src/game/world/envModifiers';
import {
  actBossKey,
  actConfig,
  actFloorConfigs,
  advanceAct,
  heritageSlots,
  HERITAGE_SLOTS_MAX,
  normalizeHeritageRelics,
} from '../src/game/campaign/actMachine';
import { ACT_BUNDLES_BY_ACT } from '../src/game/story/acts';
import { BOSS_CATALOG_VOL23 } from '../src/game/boss/bossCatalogVol23';
import { DEFAULT_SETTINGS } from '../src/game/types';

const ENGINE_SRC = readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');

function memoryProvider(): StorageProvider & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

const STORAGE_KEY = 'ironcrypt_meta_v4';

/* ------------------------------------------------------------------ */
/* (1) 设置持久化 / 钳制                                                */
/* ------------------------------------------------------------------ */

test('normalizeSettingsFields — absent settings → 100/100/shake-on defaults (v4 向后兼容)', () => {
  const s = normalizeSettingsFields({});
  assert.deepEqual(s, { bgmVolume: 100, sfxVolume: 100, screenShake: true });
  assert.deepEqual(DEFAULT_SETTINGS, { bgmVolume: 100, sfxVolume: 100, screenShake: true });
  assert.deepEqual(DEFAULT_META.settings, { bgmVolume: 100, sfxVolume: 100, screenShake: true });
});

test('normalizeSettingsFields — garbage volumes clamped, screenShake strictly boolean', () => {
  assert.equal(normalizeSettingsFields({ settings: { bgmVolume: 999, sfxVolume: -5, screenShake: false } as never }).bgmVolume, 100);
  const clamped = normalizeSettingsFields({
    settings: { bgmVolume: 999, sfxVolume: -5, screenShake: 0 },
  } as unknown as Partial<MetaProgress>);
  assert.deepEqual(clamped, { bgmVolume: 100, sfxVolume: 0, screenShake: false });
  const nan = normalizeSettingsFields({
    settings: { bgmVolume: 'loud', sfxVolume: Number.NaN, screenShake: 'no' },
  } as unknown as Partial<MetaProgress>);
  assert.deepEqual(nan, { bgmVolume: 100, sfxVolume: 100, screenShake: true });
});

test('normalizeSettingsFields — partial settings keep per-field defaults', () => {
  const s = normalizeSettingsFields({
    settings: { bgmVolume: 40 } as never,
  } as unknown as Partial<MetaProgress>);
  assert.deepEqual(s, { bgmVolume: 40, sfxVolume: 100, screenShake: true });
});

test('normalizeMetaProgress — settings survive the full clamp pipeline; old v4 save gets defaults', () => {
  const withSettings = normalizeMetaProgress({
    settings: { bgmVolume: 30, sfxVolume: 70, screenShake: false },
  } as Partial<MetaProgress>);
  assert.deepEqual(withSettings.settings, { bgmVolume: 30, sfxVolume: 70, screenShake: false });

  const oldSave = normalizeMetaProgress({ soulGems: 123 } as Partial<MetaProgress>);
  assert.deepEqual(oldSave.settings, { bgmVolume: 100, sfxVolume: 100, screenShake: true });
  assert.equal(oldSave.soulGems, 123);
});

test('settings persist through exportSaveJson → importSaveJson round-trip', () => {
  const meta = normalizeMetaProgress({
    settings: { bgmVolume: 25, sfxVolume: 85, screenShake: false },
  } as Partial<MetaProgress>);
  const imported = importSaveJson(exportJson(meta));
  assert.ok(imported.ok, 'import should succeed');
  assert.deepEqual(imported.meta.settings, { bgmVolume: 25, sfxVolume: 85, screenShake: false });

  // 手改垃圾音量在导入时被钳掉
  const raw = JSON.parse(exportJson(meta)) as Record<string, unknown>;
  raw.settings = { bgmVolume: 4321, sfxVolume: 'loud', screenShake: 1 };
  const imported2 = importSaveJson(JSON.stringify(raw));
  assert.ok(imported2.ok);
  assert.deepEqual(imported2.meta.settings, { bgmVolume: 100, sfxVolume: 100, screenShake: true });
});

test('settings persist through saveMetaProgress → loadMetaProgress (storage round-trip)', () => {
  const p = memoryProvider();
  setStorageProvider(p);
  const meta = normalizeMetaProgress({
    settings: { bgmVolume: 10, sfxVolume: 20, screenShake: false },
  } as Partial<MetaProgress>);
  saveMetaProgress(meta);
  assert.ok(p.map.get(STORAGE_KEY)?.includes('"bgmVolume":10'), 'main key written');
  assert.ok(p.map.get(STORAGE_KEY + '.bak')?.includes('"screenShake":false'), 'bak mirror written');
  const loaded = loadMetaProgress();
  assert.deepEqual(loaded.settings, { bgmVolume: 10, sfxVolume: 20, screenShake: false });
});

/** importSaveJson 的 schemaVersion 校验要求 v4 —— 统一从 normalizeMeta 结果导出。 */
function exportJson(meta: MetaProgress): string {
  return JSON.stringify({ ...meta, schemaVersion: 4 });
}

/* ------------------------------------------------------------------ */
/* (2) 音频独立音量                                                     */
/* ------------------------------------------------------------------ */

test('clampVolumePct — clamps to 0..100 ints; NaN falls back; mute wins in channelGain', () => {
  assert.equal(clampVolumePct(40), 40);
  assert.equal(clampVolumePct(999), 100);
  assert.equal(clampVolumePct(-3), 0);
  assert.equal(clampVolumePct(55.4), 55);
  assert.equal(clampVolumePct('42'), 42);
  assert.equal(clampVolumePct(Number.NaN), VOLUME_MAX);
  assert.equal(clampVolumePct(Number.NaN, 70), 70);
  assert.equal(channelGain(true, 80), 0, 'mute is the hard 0-gain override');
  assert.equal(channelGain(false, 100), 1);
  assert.equal(channelGain(false, 50), 0.5);
  assert.equal(channelGain(false, 0), 0);
});

test('audio singleton — set/get volume round-trip + clamp (headless-safe persistence)', () => {
  // 动态 import 单例（模块加载即创建；node 下 localStorage 缺失已被引擎吞掉）
  return import('../src/game/audio').then(({ audio }) => {
    const prevBgm = audio.getBgmVolume();
    const prevSfx = audio.getSfxVolume();
    try {
      assert.equal(audio.setBgmVolume(66), 66);
      assert.equal(audio.getBgmVolume(), 66);
      assert.equal(audio.setSfxVolume(33), 33);
      assert.equal(audio.getSfxVolume(), 33);
      assert.equal(audio.setBgmVolume(1000), 100);
      assert.equal(audio.setSfxVolume(-7), 0);
      assert.equal(audio.setBgmVolume(Number.NaN), 100);
    } finally {
      audio.setBgmVolume(prevBgm);
      audio.setSfxVolume(prevSfx);
    }
  });
});

/* ------------------------------------------------------------------ */
/* (3) screenShake 关闭生效（engine 源码镜像）                           */
/* ------------------------------------------------------------------ */

test('engine screenShake — default-on helper reads meta.settings (absent → enabled)', () => {
  assert.match(
    ENGINE_SRC,
    /private screenShakeEnabled\(\): boolean \{\s*return this\.meta\.settings\?\.screenShake !== false;\s*\}/,
  );
});

test('engine screenShake — cutsceneFx shake channel is gated by screenShakeEnabled()', () => {
  const cutsceneFx = ENGINE_SRC.slice(
    ENGINE_SRC.indexOf('public cutsceneFx(fx:'),
    ENGINE_SRC.indexOf('public cutsceneFx(fx:') + 400,
  );
  assert.match(cutsceneFx, /fx\.shake !== undefined && fx\.shake > 0 && this\.screenShakeEnabled\(\)/);
});

test('engine screenShake — render camera offset zeroed when disabled', () => {
  const renderBlock = ENGINE_SRC.slice(ENGINE_SRC.indexOf('private render() {'));
  assert.match(renderBlock, /shakeAllowed = this\.shakeMag > 0 && this\.screenShakeEnabled\(\)/);
  assert.match(renderBlock, /const shakeX = shakeAllowed \? \(Math\.random\(\) - 0\.5\) \* this\.shakeMag \* 2 : 0;/);
  assert.match(renderBlock, /const shakeY = shakeAllowed \? \(Math\.random\(\) - 0\.5\) \* this\.shakeMag \* 2 : 0;/);
});

test('App wires F11 + settings commits (fullscreen toggle + volume/shake handlers)', () => {
  const appSrc = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.match(appSrc, /e\.code !== 'F11'/);
  assert.match(appSrc, /requestFullscreen|exitFullscreen/);
  assert.match(appSrc, /handleToggleScreenShake/);
  assert.match(appSrc, /handleSetVolume/);
});

/* ------------------------------------------------------------------ */
/* (4) 环境词条：卷一关闭 / 卷二三开启 + 纯模块机制                       */
/* ------------------------------------------------------------------ */

test('resolveEnvModifier — vol-1 (catacombs) resolves null on every segment', () => {
  for (const segment of [1, 2, 3] as const) {
    assert.equal(resolveEnvModifier('catacombs', segment, true), null, `catacombs seg ${segment}`);
    assert.equal(resolveEnvModifier('catacombs', segment, false), null);
  }
});

test('resolveEnvModifier — frost/citadel open only on segments 2/3; flag=false always null', () => {
  assert.equal(resolveEnvModifier('frost', 1, true), null, 'frost seg 1 stays clean');
  assert.equal(resolveEnvModifier('frost', 2, true), FROST_CHILL_DEF);
  assert.equal(resolveEnvModifier('frost', 3, true), FROST_CHILL_DEF);
  assert.equal(resolveEnvModifier('frost', 2, false), null, 'flag=false wins');
  assert.equal(resolveEnvModifier('citadel', 1, true), null, 'citadel seg 1 stays clean');
  assert.equal(resolveEnvModifier('citadel', 2, true), EMBER_GROUND_DEF);
  assert.equal(resolveEnvModifier('citadel', 3, true), EMBER_GROUND_DEF);
  assert.equal(resolveEnvModifier(undefined, 2, true), null);
  assert.equal(resolveEnvModifier('frost', undefined, true), null);
});

test('VOLUME_FLOOR_CFG invariant — envModifier flags match resolveEnvModifier for all 30 acts', () => {
  for (let act = 1; act <= 30; act++) {
    const volume = actConfig(act)!.volume;
    for (const seg of actFloorConfigs(act)) {
      const resolved = resolveEnvModifier(volume, seg.segment, seg.envModifier);
      if (volume === 'catacombs' || seg.segment === 1) {
        assert.equal(seg.envModifier, false, `act ${act} seg ${seg.segment} must be false`);
        assert.equal(resolved, null);
      } else {
        assert.equal(seg.envModifier, true, `act ${act} seg ${seg.segment} must be true`);
        assert.ok(resolved !== null, `act ${act} seg ${seg.segment} should resolve`);
      }
    }
  }
});

test('frostSurgeAt — deterministic cycle: surge slow → neutral lull → wrap', () => {
  const def = FROST_CHILL_DEF;
  const active = frostSurgeAt(0, def);
  assert.equal(active.surging, true);
  assert.equal(active.speedMult, def.surgeSlowMult);
  assert.ok(active.speedMult < 1 && active.speedMult > 0.7, 'micro-slow, not a hard stun');

  const lull = frostSurgeAt(def.surgeActiveMs + 1, def);
  assert.equal(lull.surging, false);
  assert.equal(lull.speedMult, 1);

  const wrap = frostSurgeAt(def.surgeActiveMs + def.surgeLullMs + 5, def);
  assert.equal(wrap.surging, true, 'cycle wraps deterministically');
  assert.equal(wrap.speedMult, def.surgeSlowMult);

  // 同一 elapsed 永远同一结果（确定性回归）
  const a = frostSurgeAt(12345, def);
  const b = frostSurgeAt(12345, def);
  assert.deepEqual(a, b);
  // 负数安全
  assert.ok(Number.isFinite(frostSurgeAt(-1000, def).speedMult));
});

test('emberPhaseFromTimer — telegraph (no damage) then burn (damage) then cycle restart', () => {
  const def = EMBER_GROUND_DEF;
  const cycle = emberCycleSec(def);
  assert.equal(cycle, (def.emberTelegraphMs + def.emberBurnMs) / 1000);

  const early = emberPhaseFromTimer(cycle, def); // timer 刚复位 = telegraph 起点
  assert.equal(early.phase, 'telegraph');
  assert.equal(early.damaging, false);
  assert.equal(early.progress, 0);

  const lateTelegraph = emberPhaseFromTimer(def.emberBurnMs / 1000 + 0.01, def);
  assert.equal(lateTelegraph.phase, 'telegraph');
  assert.ok(lateTelegraph.progress > 0.9);

  const burn = emberPhaseFromTimer(def.emberBurnMs / 1000, def);
  assert.equal(burn.phase, 'burn');
  assert.equal(burn.damaging, true);

  const burnEnd = emberPhaseFromTimer(0.01, def);
  assert.equal(burnEnd.phase, 'burn');
  assert.ok(burnEnd.progress > 0.9);

  // 异常值安全
  assert.equal(emberPhaseFromTimer(-5, def).damaging, true, 'clamped to burn end');
  assert.equal(emberPhaseFromTimer(9999, def).phase, 'telegraph', 'clamped to cycle top');
});

test('emberZoneLayout — same seed deterministic, in-bounds, distinct seeds differ', () => {
  const room = { x: 320, y: 256, w: 320, h: 256 };
  const a = emberZoneLayout(11021, room);
  const b = emberZoneLayout(11021, room);
  assert.deepEqual(a, b, 'same seed → same layout');
  assert.equal(a.length, EMBER_GROUND_DEF.zonesPerRoom);

  const margin = EMBER_GROUND_DEF.zoneRadius + 14;
  for (const spot of a) {
    assert.ok(spot.x >= room.x + margin && spot.x <= room.x + room.w - margin, 'x in-bounds');
    assert.ok(spot.y >= room.y + margin && spot.y <= room.y + room.h - margin, 'y in-bounds');
    assert.equal(spot.radius, EMBER_GROUND_DEF.zoneRadius);
    assert.ok(spot.phaseOffsetSec >= 0 && spot.phaseOffsetSec < emberCycleSec(EMBER_GROUND_DEF));
  }

  const c = emberZoneLayout(11022, room);
  assert.notDeepEqual(a, c, 'different seed → different layout');
});

test('engine wires env modifiers — resolveEnvModifier lands per segment, ember zones spawn', () => {
  assert.match(ENGINE_SRC, /resolveEnvModifier\(actCfg\.volume, segment, segCfg\.envModifier\)/);
  assert.match(ENGINE_SRC, /kind === 'ember_ground'\) this\.spawnEmberZones\(\)/);
  assert.match(ENGINE_SRC, /private spawnEmberZones\(\)/);
  assert.match(ENGINE_SRC, /frostSurgeAt\(this\.envElapsedMs, def\)/);
  assert.match(ENGINE_SRC, /const effectiveMoveSpeed = stats\.moveSpeed \* hasteMoveMult \* this\.envSurgeMult;/);
  assert.match(ENGINE_SRC, /this\.build\.chillSpeedFactor\(\) : 1\) \* this\.envSurgeMult/);
  // 灼地伤害只在 burn 相位结算 + 玩家判圈
  assert.match(ENGINE_SRC, /emberPhaseFromTimer\(h\.timer, this\.envModifier \?\? undefined\)/);
  // 楼层重置：非战役层环境词条一律清空
  assert.match(ENGINE_SRC, /this\.envModifier = null;\s*\n\s*this\.envSurgeMult = 1;/);
});

/* ------------------------------------------------------------------ */
/* (5) Act 10 → Act 11 衔接（3 槽遗物 / 霜窟生态 / 卷二首 Boss）          */
/* ------------------------------------------------------------------ */

test('Act10→11 boundary — catacombs finale hands off to frost opener', () => {
  assert.equal(actConfig(10)?.volume, 'catacombs');
  assert.equal(actConfig(11)?.volume, 'frost');
  assert.equal(actFloorConfigs(10)[0].envModifier, false, 'vol-1 untouched');
  assert.equal(actFloorConfigs(11)[1].envModifier, true, 'frost seg2 has env modifier');
});

test('Act10→11 — advanceAct keeps the 3-slot heritage relic loadout intact', () => {
  assert.equal(HERITAGE_SLOTS_MAX, 3);
  assert.equal(heritageSlots(10), 2, 'vol-1 cap');
  assert.equal(heritageSlots(11), 3, 'vol-2 unlocks the 3rd slot');

  const relics = ['relic_compass', 'relic_frost_salt', 'relic_cat_bell'];
  const afterAct10 = advanceAct({
    currentAct: 10,
    clearedActs: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    maxUnlockedAct: 10,
    heritageRelics: relics,
  });
  assert.equal(afterAct10.currentAct, 11);
  assert.equal(afterAct10.maxUnlockedAct, 11);
  assert.deepEqual(afterAct10.clearedActs, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(afterAct10.heritageRelics, relics, 'relics ride the state untouched');

  // actMachine 钳制：Act11 的 3 槽全收；垃圾输入只留合法字符串
  assert.deepEqual(normalizeHeritageRelics(relics, 11), relics);
  assert.deepEqual(normalizeHeritageRelics([...relics, 'relic_extra'], 11).length, 3);
  assert.deepEqual(normalizeHeritageRelics([42, null, relics[0]], 11), [relics[0]]);
});

test('Act10→11 — normalized meta (save chain) carries the 3 relics into Act 11', () => {
  const meta = normalizeMetaProgress({
    currentAct: 11,
    maxUnlockedAct: 11,
    clearedActs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    heritageRelics: ['relic_compass', 'relic_frost_salt', 'relic_cat_bell'],
  } as Partial<MetaProgress>);
  assert.equal(meta.currentAct, 11);
  assert.deepEqual(meta.clearedActs, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(meta.heritageRelics.length, 3);
  assert.equal(resolveEnvModifier('frost', 2, actFloorConfigs(11)[1].envModifier), FROST_CHILL_DEF,
    'entering Act11 seg2 turns the frost chill on');
});

test('Act10→11 — vol-2 first boss wiring: engine key chain = bundle boss id = catalog key', () => {
  // engine line 707: campaignBossKey = actBossKey(act) ?? ACT_BUNDLES_BY_ACT[act]?.boss?.id ?? null
  const key = actBossKey(11) ?? ACT_BUNDLES_BY_ACT[11]?.boss?.id ?? null;
  assert.equal(key, 'boss_act11_gatekeeper', 'act11 boss comes from the act bundle (no legacy bossType)');
  assert.equal(actBossKey(19), 'boss_archlich', 'volume-boss acts keep their bossType');
  const bundle = ACT_BUNDLES_BY_ACT[11];
  assert.ok(bundle, 'act11 bundle exists');
  assert.equal(bundle.volume, 'frost');
  assert.equal(bundle.boss?.id, key, 'bundle boss id matches the resolved engine key');
  assert.ok(bundle.intro && bundle.outro, 'act intro/outro scripts present');
  assert.ok(bundle.events.length >= 2, 'in-act event rooms present');

  const entry = (BOSS_CATALOG_VOL23 as Record<string, { phases?: unknown[] }>)[key];
  assert.ok(entry, 'boss registered in bossCatalogVol23');
  assert.ok(Array.isArray(entry.phases) && entry.phases.length >= 1, 'boss has phases');
});

test('Act10→11 — engine campaign enter path mirrors relic injection (source mirror)', () => {
  // startCampaignAct(act, relics) → this.build.addRelic per relic + meta commit
  assert.match(ENGINE_SRC, /for \(const id of relics\) this\.build\.addRelic\(id\);/);
  assert.match(ENGINE_SRC, /\{ \.\.\.this\.meta, currentAct: act, heritageRelics: relics \}/);
  // 每段进入都走 loadCampaignSegment（环境词条落地 + boss 衔接共用）
  assert.match(ENGINE_SRC, /private loadCampaignSegment\(segment: 1 \| 2 \| 3\): void/);
  assert.match(ENGINE_SRC, /gameBus\.emit\('campaign:act_entered', \{ act \}\);/);
});

test('i18n — settings keys present in all 5 languages (parity guard)', () => {
  const src = readFileSync(new URL('../src/game/i18n.ts', import.meta.url), 'utf8');
  for (const key of [
    'settings.title',
    'settings.bgmVolume',
    'settings.sfxVolume',
    'settings.shake',
    'settings.shakeOff',
    'settings.fullscreen',
    'settings.window',
  ]) {
    const count = src.split(`'${key}':`).length - 1;
    assert.equal(count, 5, `i18n key '${key}' must exist in all 5 language blocks (found ${count})`);
  }
});

test('vite config — codeSplitting groups keep every src family on its own chunk', () => {
  const viteSrc = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
  for (const name of ['vendor-react', 'story-acts', 'i18n', 'render-rigs', 'content-data', 'ui-overlays', 'game-core']) {
    assert.ok(viteSrc.includes(`name: '${name}'`), `chunk group '${name}' declared`);
  }
  assert.match(viteSrc, /codeSplitting: \{\s*groups:/);
});
