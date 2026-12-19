/**
 * IRONCRYPT — CodexModal (M1): 5-tab archive/codex interface.
 *
 * Per bigger's contract this REPLACES the old chronicle modal (HubModals
 * 'chronicle' key → CodexModal) — no duplicate archive panels.
 * Tabs: 世界观 / 档案碎片(F1–F6) / 编年史 / 深渊生物图鉴 / 英雄档案.
 * Data from src/game/story/fragments.ts (+ CODEX_META thresholds); art from
 * public/assets/story/codex_*.png with .pixelated.
 */

import { useState, useEffect } from 'react';
import { getHeroPortraitDataUrl } from '../game/sprites';
import { HEROES, WEAPONS } from '../game/data';
import { ACHIEVEMENTS, ACHIEVEMENT_COUNT, ACHIEVEMENT_GROUPS, normalizeAchievementIds } from '../game/achievements/catalog';
import {
  VOL1_MOBS,
  VOL1_MOBS_BY_ACT,
  normalizeBestiaryKills,
  type Vol1BehaviorId,
  type Vol1MobDef,
} from '../game/entities/vol1Mobs';
import type { MetaProgress } from '../game/types';
import {
  vol1MysteryChains,
  vol1Pick,
  type Vol1Bilingual,
} from '../game/campaign/vol1QuestBoard';
import { t as tLang } from '../game/i18n';
import {
  CODEX_BESTIARY,
  CODEX_CHRONICLE,
  CODEX_META,
  CODEX_MIRANDA_LOG,
  CODEX_WORLDVIEW,
  FRAGMENTS,
  type CodexEntry,
} from '../game/story/fragments';
import type { LanguageCode, LocalizedText } from '../game/story/types';

interface CodexModalProps {
  meta: MetaProgress;
  lang: LanguageCode;
  onClose(): void;
}

type TabId = 'worldview' | 'fragments' | 'chronicle' | 'bestiary' | 'heroes' | 'achievements';

const pick = (text: LocalizedText, lang: LanguageCode): string => text[lang] ?? text.en;

/**
 * Codex entry id → SD art filename under public/assets/story/ (docs §7).
 * entries without a dedicated image fall back to the bestiary page / fragments
 * sheet instead of silently 404-ing.
 */
const CODEX_IMAGE_MAP: Record<string, string> = {
  'world-abyss': 'codex_abyss_gate',
  'world-beacon': 'codex_beacon_cube',
  'world-wardens': 'codex_wardens_keep',
  'world-synod': 'codex_synod_eye',
  'chron-1': 'codex_chronicle',
  'chron-2': 'codex_fragments',
  'chron-3': 'codex_chronicle',
  'chron-4': 'codex_purifiers',
  'chron-5': 'codex_chronicle',
  'chron-6': 'codex_beacon_cube',
  'best-boss_warden': 'codex_warden_boss',
  'best-boss_archlich': 'codex_archlich_boss',
  'best-boss_overlord': 'codex_overlord_boss',
  'miranda-log': 'codex_purifiers',
};

function codexImage(entryId: string): string {
  return (
    CODEX_IMAGE_MAP[entryId] ??
    (entryId.startsWith('best-') ? 'codex_bestiary_page' : 'codex_fragments')
  );
}

const BOSS_LIST: Array<{ name: string; zh: string; accent: string }> = [
  { name: 'THE IRON WARDEN', zh: '钢铁守望者', accent: '#f59e0b' },
  { name: 'CRYO ARCHLICH', zh: '冰霜大巫妖', accent: '#38bdf8' },
  { name: 'CRIMSON OVERLORD', zh: '绯红霸主', accent: '#f43f5e' },
];

/** V1-Codex: 16 种攻击行为的双语标签（vol1Mobs.Vol1BehaviorId）。 */
const VOL1_BEHAVIOR_LABELS: Record<Vol1BehaviorId, { zh: string; en: string }> = {
  slash_rush: { zh: '突进斩击', en: 'Slash Rush' },
  shield_bash: { zh: '盾击冲撞', en: 'Shield Bash' },
  spread_3: { zh: '三向散射', en: '3-Way Spread' },
  sniper_line: { zh: '狙击射线', en: 'Sniper Line' },
  lob_pool: { zh: '抛投弹坑', en: 'Lob Pool' },
  boomerang_axe: { zh: '回旋飞斧', en: 'Boomerang Axe' },
  ring_8: { zh: '八方弹环', en: '8-Way Ring' },
  spiral_volley: { zh: '螺旋弹幕', en: 'Spiral Volley' },
  wall_charge: { zh: '直线冲锋', en: 'Wall Charge' },
  blink_backstab: { zh: '闪现背刺', en: 'Blink Backstab' },
  suicide_burst: { zh: '自爆冲击', en: 'Suicide Burst' },
  cross_turret: { zh: '十字炮台', en: 'Cross Turret' },
  summon_adds: { zh: '召唤援军', en: 'Summon Adds' },
  support_buff: { zh: '增益辅助', en: 'Support Buff' },
  cone_spray: { zh: '锥形喷洒', en: 'Cone Spray' },
  homing_arc: { zh: '追踪弧光', en: 'Homing Arc' },
};

export function CodexModal({ meta, lang, onClose }: CodexModalProps) {
  const [tab, setTab] = useState<TabId>('worldview');
  const collected = meta.storyFlags.fragments;
  const n = collected.length;
  // M5-A: achievements tab — unlocked count reads meta.unlockedAchievements.
  const unlockedAch = normalizeAchievementIds(meta.unlockedAchievements);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Capture phase + stopPropagation: Esc must not leak to the engine's
      // pause toggle (or any other handler) behind the modal.
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const tabs: Array<{ id: TabId; label: string; enabled: boolean }> = [
    { id: 'worldview', label: lang === 'zh' ? '世界观' : 'World', enabled: true },
    { id: 'fragments', label: lang === 'zh' ? `档案碎片 ${n}/6` : 'Fragments', enabled: true },
    // Tab stays open for the lifetime stats + boss bestiary; the chronicle
    // *text* inside is gated at 4 fragments (docs §3.2).
    { id: 'chronicle', label: lang === 'zh' ? '编年史' : 'Chronicle', enabled: true },
    { id: 'bestiary', label: lang === 'zh' ? '生物图鉴' : 'Bestiary', enabled: n >= CODEX_META.fragmentThresholds.bestiary },
    { id: 'heroes', label: lang === 'zh' ? '英雄档案' : 'Heroes', enabled: true },
    { id: 'achievements', label: lang === 'zh' ? `成就 ${unlockedAch.length}/${ACHIEVEMENT_COUNT}` : `Achievements ${unlockedAch.length}/${ACHIEVEMENT_COUNT}`, enabled: true },
  ];

  return (
    <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
      <div className="pixel-frame-dark w-[min(94vw,860px)] max-h-[86vh] flex flex-col">
        {/* header */}
        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b-2 border-[#090a0f]">
          <h2 className="font-pixel-display text-base text-[#e2c9a0]">
            {lang === 'zh' ? '档案台' : 'Codex'}
          </h2>
          <button
            className="pixel-frame px-3 py-1 text-[10px] font-pixel-display text-[#fde047]"
            onClick={onClose}
          >
            {lang === 'zh' ? '关闭' : 'Close'} (Esc)
          </button>
        </div>

        {/* tabs */}
        <div className="flex flex-wrap gap-1.5 px-4 pt-3">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              disabled={!tb.enabled}
              onClick={() => tb.enabled && setTab(tb.id)}
              className={`px-3 py-1.5 text-[10px] font-pixel-display border-2 ${
                tab === tb.id
                  ? 'border-[#facc15] bg-[#3a2c14] text-[#fde047]'
                  : tb.enabled
                    ? 'border-[#6b4728] bg-[#241b12] text-[#e2c9a0] hover:border-[#c99762]'
                    : 'border-[#2a2d3a] bg-[#14161d] text-[#4b5563] cursor-not-allowed'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {/* content */}
        <div className="overflow-y-auto px-4 py-4 flex flex-col gap-3">
          {tab === 'worldview' && <EntryList entries={CODEX_WORLDVIEW} lang={lang} collected={collected} />}
          {tab === 'fragments' && (
            <>
              <FragmentGrid lang={lang} collected={collected} />
              {/* V1-Mystery-Board: 第一卷 · 调查线索板（4 跨幕链 + 6 主线证物）。 */}
              <Vol1MysteryBoardSection meta={meta} lang={lang} />
            </>
          )}
          {tab === 'chronicle' && (
            <>
              {/* lifetime stats (always visible) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
                  <div className="text-[10px] text-[#94a3b8]">{lang === 'zh' ? '最深楼层' : 'Best floor'}</div>
                  <div className="font-pixel-display text-sm text-[#fde047] mt-1.5">{meta.bestFloor}</div>
                </div>
                <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
                  <div className="text-[10px] text-[#94a3b8]">{lang === 'zh' ? '总局数' : 'Runs'}</div>
                  <div className="font-pixel-display text-sm text-[#f8fafc] mt-1.5">{meta.totalRuns}</div>
                </div>
                <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
                  <div className="text-[10px] text-[#94a3b8]">{lang === 'zh' ? '总击杀' : 'Foes slain'}</div>
                  <div className="font-pixel-display text-sm text-[#fb923c] mt-1.5">{meta.totalKills}</div>
                </div>
                <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
                  <div className="text-[10px] text-[#94a3b8]">{lang === 'zh' ? '武器图鉴' : 'Armory'}</div>
                  <div className="font-pixel-display text-sm text-[#38bdf8] mt-1.5">{meta.unlockedWeapons.length}/{WEAPONS.length}</div>
                </div>
              </div>

              {/* boss bestiary */}
              <div>
                <h3 className="font-pixel-display text-xs text-[#cbd5e1] mb-3">
                  {lang === 'zh' ? '守墓人·三守护者' : 'Guardians of the Seal'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {BOSS_LIST.map((boss) => {
                    const slain = meta.bossesDefeated.includes(boss.name);
                    return (
                      <div key={boss.name} className="bg-[#1b1c24] border-2 border-[#101116] p-3.5 text-center">
                        <div className={`font-pixel-display text-[11px] mb-1.5`} style={{ color: slain ? boss.accent : '#94a3b8' }}>
                          {lang === 'zh' ? boss.zh : boss.name}
                        </div>
                        <div className={`text-[10px] font-pixel-display ${slain ? 'text-[#4ade80]' : 'text-[#64748b]'}`}>
                          {slain ? (lang === 'zh' ? '已击败' : 'Defeated') : (lang === 'zh' ? '未发现' : 'Undiscovered')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* chronicle text — gated at 4 fragments (docs §3.2) */}
              {n >= CODEX_META.fragmentThresholds.chronicle ? (
                <EntryList entries={CODEX_CHRONICLE} lang={lang} collected={collected} />
              ) : (
                <LockedNote zh={`收集 ${CODEX_META.fragmentThresholds.chronicle} 份档案碎片解锁编年史`} en={`Collect ${CODEX_META.fragmentThresholds.chronicle} fragments to unlock the Chronicle`} lang={lang} />
              )}
            </>
          )}
          {tab === 'bestiary' && (
            n >= CODEX_META.fragmentThresholds.bestiary ? (
              <>
                <EntryList entries={CODEX_BESTIARY} lang={lang} collected={collected} />
                {/* V1-Codex: 第一卷 · 石墓 90 怪图鉴（Act 01–10 分页，已发现计数）。 */}
                <Vol1BestiarySection meta={meta} lang={lang} />
              </>
            ) : (
              <LockedNote zh={`收集 ${CODEX_META.fragmentThresholds.bestiary} 份档案碎片解锁`} en={`Collect ${CODEX_META.fragmentThresholds.bestiary} fragments to unlock`} lang={lang} />
            )
          )}
          {tab === 'bestiary' && n >= CODEX_META.fragmentThresholds.mirandaLog && (
            <EntryCard entry={CODEX_MIRANDA_LOG} lang={lang} />
          )}
          {tab === 'achievements' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-pixel-display text-xs text-[#e2c9a0]">
                  {lang === 'zh' ? '成就进度' : 'Progress'}
                </h3>
                <span className="font-pixel-display text-sm text-[#fde047] tabular-nums">
                  {unlockedAch.length}/{ACHIEVEMENT_COUNT}
                </span>
              </div>
              {/* progress bar */}
              <div className="h-2 bg-[#121319] border border-[#2c3040] overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${(unlockedAch.length / ACHIEVEMENT_COUNT) * 100}%`,
                    background: 'linear-gradient(90deg, #c99762 0%, #facc15 100%)',
                  }}
                />
              </div>
              {ACHIEVEMENT_GROUPS.map((group) => (
                <div key={group.id} className="flex flex-col gap-2">
                  <h4 className="font-pixel-display text-[10px] text-[#c99762] tracking-wider">
                    {lang === 'zh' ? group.label.zh : group.label.en}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ACHIEVEMENTS.filter((a) => a.group === group.id).map((a) => {
                      const got = unlockedAch.includes(a.id);
                      const masked = a.hidden && !got;
                      return (
                        <div
                          key={a.id}
                          className={`flex gap-2.5 p-2.5 border-2 ${
                            got ? 'bg-[#2b2117] border-[#c99762]' : 'bg-[#14161d] border-[#101116]'
                          }`}
                        >
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 shrink-0 border-2 ${
                              got ? 'border-[#facc15] text-[#fde047] bg-[#3a2c14]' : 'border-[#2c3040] text-[#4b5563] bg-[#121319]'
                            }`}
                            aria-hidden="true"
                          >
                            {got ? '★' : '🔒'}
                          </span>
                          <div className="min-w-0">
                            <div className={`font-pixel-display text-[11px] ${got ? 'text-[#fde047]' : 'text-[#94a3b8]'}`}>
                              {masked ? (lang === 'zh' ? '？？？' : '???') : lang === 'zh' ? a.title.zh : a.title.en}
                            </div>
                            <p className={`text-[10px] leading-snug mt-0.5 ${got ? 'text-[#cbd5e1]' : 'text-[#64748b]'}`}>
                              {masked
                                ? lang === 'zh' ? '隐藏成就 —— 继续探索铁墓。' : 'Hidden achievement — keep exploring.'
                                : lang === 'zh' ? a.desc.zh : a.desc.en}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
          {tab === 'heroes' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {HEROES.map((h) => {
                const stage = meta.heroQuestStage[h.id] ?? 0;
                return (
                  <div key={h.id} className="flex gap-3 bg-[#1b1c24] border-2 border-[#101116] p-3">
                    <div className="w-16 h-16 shrink-0 flex items-center justify-center border-2 border-[#090a0f]" style={{ background: '#171d29' }}>
                      <img src={getHeroPortraitDataUrl(h.id)} alt={h.name} className="w-full h-full object-cover pixelated" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-pixel-display text-xs text-[#f8fafc]">{h.name}</div>
                      <div className="text-[10px] text-[#94a3b8] font-pixel-display">{h.title}</div>
                      <div className="mt-1.5 flex items-center gap-1" title={lang === 'zh' ? '个人任务进度' : 'Quest progress'}>
                        {[1, 2, 3].map((s) => (
                          <span
                            key={s}
                            className={`inline-block w-4 h-2 border ${
                              stage >= s ? 'bg-[#facc15] border-[#facc15]' : 'bg-transparent border-[#4b5563]'
                            }`}
                          />
                        ))}
                        <span className="text-[10px] text-[#64748b] ml-1">{stage}/3</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EntryList({ entries, lang, collected }: { entries: CodexEntry[]; lang: LanguageCode; collected: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      {entries.map((e) => <EntryCard key={e.id} entry={e} lang={lang} />)}
      {collected.length >= 6 && entries === CODEX_WORLDVIEW && null}
    </div>
  );
}

function EntryCard({ entry, lang }: { entry: CodexEntry; lang: LanguageCode }) {
  const img = `assets/story/${codexImage(entry.id)}.png`;
  return (
    <div className="flex gap-3 bg-[#1b1c24] border-2 border-[#101116] p-3">
      <div className="w-28 h-20 shrink-0 bg-[#121319] border border-[#2c3040] flex items-center justify-center overflow-hidden">
        <img
          src={img}
          alt=""
          className="w-full h-full object-cover pixelated opacity-90"
          onError={(ev) => { (ev.target as HTMLImageElement).style.display = 'none'; }}
        />
      </div>
      <div className="min-w-0">
        <div className="font-pixel-display text-xs text-[#fde047]">{pick(entry.title, lang)}</div>
        <p className="text-xs text-[#cbd5e1] mt-1 leading-relaxed">{pick(entry.body, lang)}</p>
      </div>
    </div>
  );
}

function FragmentGrid({ lang, collected }: { lang: LanguageCode; collected: string[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {FRAGMENTS.map((f) => {
        const got = collected.includes(f.id);
        return (
          <div
            key={f.id}
            className={`bg-[#1b1c24] border-2 p-3 ${got ? 'border-[#c99762]' : 'border-[#101116]'}`}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className={`inline-flex items-center justify-center w-7 h-7 font-pixel-display text-xs border-2 ${
                  got ? 'border-[#facc15] text-[#fde047] bg-[#3a2c14]' : 'border-[#2c3040] text-[#4b5563] bg-[#121319]'
                }`}
              >
                {f.id}
              </span>
              <span className="font-pixel-display text-xs text-[#f8fafc]">
                {got ? pick(f.title, lang) : lang === 'zh' ? '？？？' : '???'}
              </span>
            </div>
            <p className={`text-xs leading-relaxed ${got ? 'text-[#cbd5e1]' : 'text-[#4b5563] blur-[2px] select-none'}`}>
              {got ? pick(f.body, lang) : lang === 'zh' ? '尚未收集 —— 继续深入铁墓。' : 'Not yet recovered — descend further.'}
            </p>
            <div className="text-[10px] text-[#64748b] mt-1.5 font-pixel-display">
              {lang === 'zh' ? '位置' : 'Floor'}: {f.floor}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LockedNote({ zh, en, lang }: { zh: string; en: string; lang: LanguageCode }) {
  return (
    <div className="bg-[#14161d] border-2 border-[#101116] p-6 text-center">
      <p className="text-xs text-[#64748b] font-pixel-display">🔒 {lang === 'zh' ? zh : en}</p>
    </div>
  );
}

/**
 * V1-Codex: 第一卷「石墓 90 怪图鉴」— Act 01–10 分页切换，每幕 3×3 = 9 只。
 * 128×128 精灵从 `assets/sprites/vol1/actXX_mobs.png`（384×384 九宫格）按
 * backgroundSize 300% / position 0|50|100% 精准裁格，imageRendering pixelated。
 * 未遭遇 → 剪影（brightness-0 opacity-60）+「???」；已遭遇 → 真图 + 双语名 +
 * 攻击行为标签 + 击杀数 + 小传（meta.bestiaryKills，归一化后消费）。
 */
function Vol1BestiarySection({ meta, lang }: { meta: MetaProgress; lang: LanguageCode }) {
  const kills = normalizeBestiaryKills(meta.bestiaryKills);
  const discovered = VOL1_MOBS.filter((m) => (kills[m.id] ?? 0) > 0).length;
  const [act, setAct] = useState(() => Math.min(10, Math.max(1, meta.currentAct || 1)));
  const mobs = VOL1_MOBS_BY_ACT[act] ?? [];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="font-pixel-display text-xs text-[#e2c9a0]">
          {lang === 'zh'
            ? `第一卷 · 石墓 90 怪图鉴（已发现 ${discovered} / 90）`
            : `Vol 1 · Crypt Bestiary (Discovered ${discovered} / 90)`}
        </h3>
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((a) => (
            <button
              key={a}
              onClick={() => setAct(a)}
              className={`px-2 py-1 text-[9px] font-pixel-display border-2 cursor-pointer ${
                act === a
                  ? 'border-[#facc15] bg-[#3a2c14] text-[#fde047]'
                  : 'border-[#6b4728] bg-[#241b12] text-[#e2c9a0] hover:border-[#c99762]'
              }`}
            >
              {lang === 'zh' ? `第${a}幕` : String(a).padStart(2, '0')}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {mobs.map((mob) => (
          <Vol1MobCell key={mob.id} mob={mob} kills={kills[mob.id] ?? 0} lang={lang} />
        ))}
      </div>
    </div>
  );
}

function Vol1MobCell({ mob, kills, lang }: { mob: Vol1MobDef; kills: number; lang: LanguageCode }) {
  const found = kills > 0;
  const behavior = VOL1_BEHAVIOR_LABELS[mob.behavior];
  const name = lang === 'zh' ? mob.name.zh : mob.name.en;
  const alt = lang === 'zh' ? mob.name.en : mob.name.zh;
  const lore = lang === 'zh' ? mob.lore.zh : mob.lore.en;
  return (
    <div
      className={`p-2 border-2 ${found ? 'bg-[#1b1c24] border-[#c99762]' : 'bg-[#14161d] border-[#101116]'}`}
      title={found ? name : '???'}
    >
      <div
        className={`w-full aspect-square ${found ? '' : 'brightness-0 opacity-60'}`}
        style={{
          backgroundImage: `url(${mob.spriteSheet})`,
          backgroundSize: '300% 300%',
          backgroundPosition: `${mob.cellCol * 50}% ${mob.cellRow * 50}%`,
          imageRendering: 'pixelated',
        }}
      />
      <div
        className="font-pixel-display text-[10px] mt-1.5 truncate"
        style={{ color: found ? '#fde047' : '#64748b' }}
      >
        {found ? name : '???'}
      </div>
      {found ? (
        <>
          <div className="text-[9px] text-[#94a3b8] truncate mt-0.5">{alt}</div>
          <div className="text-[9px] text-[#38bdf8] font-pixel-display mt-0.5">
            {lang === 'zh' ? behavior.zh : behavior.en}
          </div>
          <div className="text-[9px] text-[#4ade80] font-pixel-display tabular-nums mt-0.5">
            {lang === 'zh' ? `击杀 ${kills}` : `Slain ${kills}`}
          </div>
          <p className="text-[9px] text-[#64748b] leading-snug mt-1">{lore}</p>
        </>
      ) : (
        <div className="text-[9px] text-[#4b5563] font-pixel-display mt-0.5">
          {lang === 'zh' ? '尚未遭遇' : 'Undiscovered'}
        </div>
      )}
    </div>
  );
}

/**
 * V1-Mystery-Board: 第一卷 · 调查线索板 — 4 条跨幕故事链进度卡 + 6 件主线
 * 关键证物收集卡。未发现 = 灰态（证物剪影 brightness-0 + 悬念暗语）；
 * 已发现 = 高亮（真图 + 已揭晓摘要）。数据全部来自纯模块 vol1QuestBoard。
 */
function Vol1MysteryBoardSection({ meta, lang }: { meta: MetaProgress; lang: LanguageCode }) {
  const board = vol1MysteryChains(meta);
  const bi = (text: Vol1Bilingual) => vol1Pick(text, lang);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="font-pixel-display text-xs text-[#e2c9a0]">
          {tLang('codex.mystery.title', lang)}
        </h3>
        <span className="font-pixel-display text-[10px] text-[#fde047] tabular-nums">
          {bi({ zh: `线索 ${board.chainsDiscovered}/4 · 证物 ${board.keyItemsFound}/6`, en: `Chains ${board.chainsDiscovered}/4 · Evidence ${board.keyItemsFound}/6` })}
        </span>
      </div>

      {/* 4 条跨幕故事链 */}
      <div>
        <h4 className="font-pixel-display text-[10px] text-[#c99762] tracking-wider mb-1.5">
          {tLang('codex.mystery.chains', lang)}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {board.chains.map((chain) => (
            <div
              key={chain.id}
              className={`p-2.5 border-2 ${chain.discovered ? 'bg-[#2b2117] border-[#c99762]' : 'bg-[#14161d] border-[#101116]'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`font-pixel-display text-[11px] truncate ${chain.discovered ? 'text-[#fde047]' : 'text-[#94a3b8]'}`}>
                  {chain.discovered ? bi(chain.title) : '???'}
                </span>
                <span className={`shrink-0 text-[9px] font-pixel-display border px-1.5 py-0.5 ${chain.discovered ? 'border-[#facc15] text-[#fde047] bg-[#3a2c14]' : 'border-[#2c3040] text-[#4b5563] bg-[#121319]'}`}>
                  {chain.discovered ? tLang('codex.mystery.discovered', lang) : tLang('codex.mystery.undiscovered', lang)}
                </span>
              </div>
              <div className="text-[9px] text-[#64748b] font-pixel-display mt-1 tabular-nums">
                {tLang('codex.mystery.acts', lang)}: {chain.acts.map((a) => String(a).padStart(2, '0')).join(' · ')}
                {chain.discovered ? ` · ${chain.actsVisited}/${chain.acts.length}` : ''}
              </div>
              <p className={`text-[10px] leading-snug mt-1 ${chain.discovered ? 'text-[#cbd5e1]' : 'text-[#4b5563] blur-[1.5px] select-none'}`}>
                {bi(chain.hint)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 6 件主线关键证物 */}
      <div>
        <h4 className="font-pixel-display text-[10px] text-[#c99762] tracking-wider mb-1.5">
          {tLang('codex.mystery.keyItems', lang)}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {board.keyItems.map((item) => (
            <div
              key={item.id}
              className={`flex gap-2.5 p-2.5 border-2 ${item.found ? 'bg-[#2b2117] border-[#c99762]' : 'bg-[#14161d] border-[#101116]'}`}
            >
              <div className={`w-10 h-10 shrink-0 bg-[#121319] border border-[#2c3040] flex items-center justify-center overflow-hidden ${item.found ? '' : 'grayscale'}`}>
                <img
                  src={`assets/icons/inventory/${item.id}.png`}
                  alt=""
                  className={`w-full h-full object-contain pixelated ${item.found ? 'opacity-95' : 'brightness-0 opacity-60'}`}
                  onError={(ev) => { (ev.target as HTMLImageElement).style.display = 'none'; }}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`font-pixel-display text-[11px] truncate ${item.found ? 'text-[#fde047]' : 'text-[#94a3b8]'}`}>
                    {item.found ? bi(item.name) : '???'}
                  </span>
                  <span className={`shrink-0 text-[9px] font-pixel-display ${item.found ? 'text-[#4ade80]' : 'text-[#4b5563]'}`}>
                    {item.found ? tLang('codex.mystery.keyFound', lang) : tLang('codex.mystery.keyMissing', lang)}
                  </span>
                </div>
                <div className="text-[9px] text-[#64748b] font-pixel-display mt-0.5 tabular-nums">
                  {tLang('codex.mystery.acts', lang)}: {String(item.actSource).padStart(2, '0')}
                </div>
                <p className={`text-[10px] leading-snug mt-0.5 ${item.found ? 'text-[#cbd5e1]' : 'text-[#4b5563]'}`}>
                  {bi(item.hint)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
