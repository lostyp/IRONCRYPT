/**
 * IRONCRYPT — CampaignSelectModal (E1-b / E2 UI): 30-act campaign selector
 * with integrated Heritage Relic Loadout bar.
 *
 * Pure prop-driven UI component (zero localStorage / meta mutation).
 * Visual language: iron-tomb .pixel-frame / .pixel-frame-dark /
 * .weapon-slot-active, capture-phase keyboard + gamepad navigation.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { RELIC_BY_ID } from '../game/build/relics';
import type { RelicDef, RelicRarity } from '../game/build/types';
import {
  CAMPAIGN_ACTS,
  heritageSlots,
  type ActConfig,
  type CampaignState,
  type VolumeId,
} from '../game/campaign/actMachine';
import { ACT_BUNDLES } from '../game/story/acts';
import type { ActBundle } from '../game/story/acts/types';
import type { LanguageCode, LocalizedText } from '../game/story/types';
import { t as tLang } from '../game/i18n';
import { vol1Pick, type Vol1Objective } from '../game/campaign/vol1QuestBoard';

export interface CampaignSelectModalProps {
  campaign: CampaignState;
  lang: LanguageCode;
  availableRelicIds: string[];
  actBestSeconds?: Record<number, number>;
  /** V1-Mystery-Board: 第一卷主线指引条（顶部；null/缺省不渲染）。 */
  vol1Objective?: Vol1Objective | null;
  onSelectAct(act: number): void;
  onUpdateHeritage(relicIds: string[]): void;
  onClose(): void;
}

interface VolumeMeta {
  id: VolumeId;
  range: [number, number];
  accent: string;
  label: LocalizedText;
  sub: LocalizedText;
}

const VOLUMES: VolumeMeta[] = [
  {
    id: 'catacombs',
    range: [1, 10],
    accent: '#c99762',
    label: { zh: '卷一 · 石墓', en: 'Vol I · Catacombs' },
    sub: { zh: 'Act 01–10', en: 'Acts 01–10' },
  },
  {
    id: 'frost',
    range: [11, 20],
    accent: '#38bdf8',
    label: { zh: '卷二 · 霜窟', en: 'Vol II · Frost' },
    sub: { zh: 'Act 11–20', en: 'Acts 11–20' },
  },
  {
    id: 'citadel',
    range: [21, 30],
    accent: '#f43f5e',
    label: { zh: '卷三 · 黑曜堡', en: 'Vol III · Citadel' },
    sub: { zh: 'Act 21–30', en: 'Acts 21–30' },
  },
];

const RARITY_BORDER: Record<RelicRarity, string> = {
  common: '#64748b',
  rare: '#38bdf8',
  epic: '#f59e0b',
  legendary: '#f43f5e',
};

const RARITY_LABEL: Record<RelicRarity, LocalizedText> = {
  common: { zh: '普通', en: 'Common' },
  rare: { zh: '稀有', en: 'Rare' },
  epic: { zh: '史诗', en: 'Epic' },
  legendary: { zh: '传说', en: 'Legendary' },
};

const BUNDLE_BY_ACT: Record<number, ActBundle> = ACT_BUNDLES.reduce<Record<number, ActBundle>>(
  (acc, b) => {
    acc[b.act] = b;
    return acc;
  },
  {},
);

function pickText(text: LocalizedText, lang: LanguageCode): string {
  return text[lang] ?? (lang === 'zh' ? text.zh : text.en);
}

function formatTime(seconds?: number): string | null {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function volumeForAct(act: number): VolumeId {
  if (act >= 21) return 'citadel';
  if (act >= 11) return 'frost';
  return 'catacombs';
}

export const CampaignSelectModal: React.FC<CampaignSelectModalProps> = ({
  campaign,
  lang,
  availableRelicIds,
  actBestSeconds,
  vol1Objective,
  onSelectAct,
  onUpdateHeritage,
  onClose,
}) => {
  const isZh = lang === 'zh';
  // V1-Mystery-Board: 顶部主线指引条双语文案。
  const vol1ObjTitle = vol1Objective ? vol1Pick(vol1Objective.title, lang) : '';
  const vol1ObjHint = vol1Objective ? vol1Pick(vol1Objective.hint, lang) : '';
  const clampedCurrent = Math.max(1, Math.min(CAMPAIGN_ACTS.length, campaign.currentAct || 1));
  const maxUnlocked = Math.max(1, Math.min(CAMPAIGN_ACTS.length, campaign.maxUnlockedAct || 1));

  const [activeVolume, setActiveVolume] = useState<VolumeId>(() => volumeForAct(clampedCurrent));
  const [selectedAct, setSelectedAct] = useState<number>(clampedCurrent);
  const [hoveredRelicId, setHoveredRelicId] = useState<string | null>(null);
  const [iconFailed, setIconFailed] = useState<Record<string, boolean>>({});

  /**
   * V1-Playtest-Fix: 弹窗对话框引用 — Enter/Space 判定焦点是否在弹窗内，
   * 挂载时自动聚焦当前选中幕卡（鼠标失效 + 键盘失效双重根治）。
   */
  const dialogRef = useRef<HTMLDivElement>(null);

  // V1-Playtest-Fix: 弹窗打开（挂载）时自动同步 selectedAct / activeVolume
  // 到最新 campaign.currentAct（如通完 Act 02 自动落在 Act 03）。
  useEffect(() => {
    const nextAct = Math.max(1, Math.min(CAMPAIGN_ACTS.length, campaign.currentAct || 1));
    setSelectedAct(nextAct);
    setActiveVolume(volumeForAct(nextAct));
  }, [campaign.currentAct]);

  // V1-Playtest-Fix: 挂载时自动聚焦当前选中幕卡（键盘操作入口）。
  useEffect(() => {
    const el = dialogRef.current?.querySelector<HTMLElement>(
      `[data-act-card="true"][data-act="${selectedAct}"]`,
    );
    el?.focus();
    // 只在挂载时聚焦一次（后续由键盘/鼠标驱动）。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearedSet = useMemo(() => new Set(campaign.clearedActs), [campaign.clearedActs]);

  const volumeActs = useMemo<ActConfig[]>(
    () => CAMPAIGN_ACTS.filter((a) => a.volume === activeVolume),
    [activeVolume],
  );

  const selectedConfig = useMemo<ActConfig>(
    () => CAMPAIGN_ACTS.find((a) => a.act === selectedAct) ?? CAMPAIGN_ACTS[0],
    [selectedAct],
  );
  const selectedBundle = BUNDLE_BY_ACT[selectedConfig.act];
  const selectedUnlocked = selectedConfig.act <= maxUnlocked;
  const activeSlotCap = heritageSlots(selectedConfig.act);
  const validSavedCount = useMemo(
    () => campaign.heritageRelics.filter((id) => Boolean(RELIC_BY_ID[id])).length,
    [campaign.heritageRelics],
  );
  // Preserve full unlocked heritage capacity (up to 3 in Vol II+) so viewing a
  // Vol I act never silently trims the saved 3rd relic slot.
  const editSlotCap = Math.max(heritageSlots(maxUnlocked), Math.min(3, validSavedCount));

  const uniqueAvailableRelics = useMemo<RelicDef[]>(() => {
    const seen = new Set<string>();
    const out: RelicDef[] = [];
    for (const id of availableRelicIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const def = RELIC_BY_ID[id];
      if (def) out.push(def);
    }
    return out;
  }, [availableRelicIds]);

  const equippedRelics = useMemo<string[]>(
    () => campaign.heritageRelics.filter((id) => Boolean(RELIC_BY_ID[id])).slice(0, editSlotCap),
    [campaign.heritageRelics, editSlotCap],
  );
  const equippedSet = useMemo(() => new Set(equippedRelics), [equippedRelics]);

  const inspectedRelic: RelicDef | undefined = hoveredRelicId
    ? RELIC_BY_ID[hoveredRelicId]
    : equippedRelics.length > 0
      ? RELIC_BY_ID[equippedRelics[equippedRelics.length - 1]]
      : uniqueAvailableRelics[0];

  const switchVolume = useCallback(
    (vol: VolumeId) => {
      if (vol === activeVolume) return;
      audio.uiClick();
      setActiveVolume(vol);
      const acts = CAMPAIGN_ACTS.filter((a) => a.volume === vol);
      const preferred =
        acts.find((a) => a.act === clampedCurrent) ??
        acts.find((a) => a.act <= maxUnlocked) ??
        acts[0];
      if (preferred) setSelectedAct(preferred.act);
    },
    [activeVolume, clampedCurrent, maxUnlocked],
  );

  const cycleVolume = useCallback(
    (delta: number) => {
      const idx = VOLUMES.findIndex((v) => v.id === activeVolume);
      const next = VOLUMES[(idx + delta + VOLUMES.length) % VOLUMES.length];
      switchVolume(next.id);
    },
    [activeVolume, switchVolume],
  );

  const moveGrid = useCallback(
    (dx: number, dy: number) => {
      const idx = volumeActs.findIndex((a) => a.act === selectedAct);
      const curIdx = idx >= 0 ? idx : 0;
      const cols = 5;
      const row = Math.floor(curIdx / cols);
      const col = curIdx % cols;
      const nextRow = (row + dy + 2) % 2;
      const nextCol = (col + dx + cols) % cols;
      const target = volumeActs[nextRow * cols + nextCol];
      if (target) {
        audio.uiClick();
        setSelectedAct(target.act);
      }
    },
    [volumeActs, selectedAct],
  );

  const handleLaunch = useCallback(() => {
    if (!selectedUnlocked) return;
    audio.uiClick();
    onSelectAct(selectedConfig.act);
  }, [selectedUnlocked, selectedConfig.act, onSelectAct]);

  const handleToggleRelic = useCallback(
    (relicId: string) => {
      audio.uiClick();
      if (equippedSet.has(relicId)) {
        onUpdateHeritage(equippedRelics.filter((id) => id !== relicId));
        return;
      }
      if (equippedRelics.length < editSlotCap) {
        onUpdateHeritage([...equippedRelics, relicId]);
      } else {
        // Replace oldest equipped slot for effortless 1-click / gamepad swapping
        onUpdateHeritage([...equippedRelics.slice(1), relicId]);
      }
    },
    [equippedRelics, equippedSet, editSlotCap, onUpdateHeritage],
  );

  const handleClearSlot = useCallback(
    (relicId: string) => {
      audio.uiClick();
      onUpdateHeritage(equippedRelics.filter((id) => id !== relicId));
    },
    [equippedRelics, onUpdateHeritage],
  );

  /* --------------------- capture-phase keyboard ---------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          audio.uiClick();
          onClose();
          break;
        case 'w':
        case 'W':
        case 'ArrowUp':
          e.preventDefault();
          moveGrid(0, -1);
          break;
        case 's':
        case 'S':
        case 'ArrowDown':
          e.preventDefault();
          moveGrid(0, 1);
          break;
        case 'a':
        case 'A':
        case 'ArrowLeft':
          e.preventDefault();
          moveGrid(-1, 0);
          break;
        case 'd':
        case 'D':
        case 'ArrowRight':
          e.preventDefault();
          moveGrid(1, 0);
          break;
        case 'q':
        case 'Q':
        case '[':
          e.preventDefault();
          cycleVolume(-1);
          break;
        case ']':
          e.preventDefault();
          cycleVolume(1);
          break;
        case 'Enter':
        case ' ': {
          const activeEl = document.activeElement as HTMLElement | null;
          // V1-Playtest-Fix: 只有焦点确实在弹窗内且落在非幕卡控件上时，
          // 才把 Enter 让给该控件的原生激活——杜绝背后 TitleScreen 按钮
          // 保焦导致按 Enter 反而关窗 / 无响应。
          const insideDialog = dialogRef.current?.contains(activeEl) ?? false;
          const isNonActControl =
            insideDialog &&
            Boolean(activeEl?.closest('button, [role="tab"], [role="button"], a, input, select')) &&
            activeEl?.dataset.actCard !== 'true';
          if (isNonActControl) {
            // Let native button activation run for relic slots, relic pool, volume tabs, CTA, and close.
            return;
          }
          e.preventDefault();
          handleLaunch();
          break;
        }
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, moveGrid, cycleVolume, handleLaunch]);

  /* ------------------------ gamepad polling -------------------------- */
  useEffect(() => {
    let raf = 0;
    let prevA = false;
    let prevB = false;
    let prevLB = false;
    let prevRB = false;
    let prevLeft = false;
    let prevRight = false;
    let prevUp = false;
    let prevDown = false;

    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const a = !!pad.buttons[0]?.pressed;
        const b = !!pad.buttons[1]?.pressed;
        const lb = !!pad.buttons[4]?.pressed;
        const rb = !!pad.buttons[5]?.pressed;
        const up = !!pad.buttons[12]?.pressed || (pad.axes[1] ?? 0) < -0.6;
        const down = !!pad.buttons[13]?.pressed || (pad.axes[1] ?? 0) > 0.6;
        const left = !!pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.6;
        const right = !!pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.6;

        if (b && !prevB) {
          audio.uiClick();
          onClose();
        } else if (a && !prevA) {
          handleLaunch();
        } else if (lb && !prevLB) {
          cycleVolume(-1);
        } else if (rb && !prevRB) {
          cycleVolume(1);
        } else if (left && !prevLeft) {
          moveGrid(-1, 0);
        } else if (right && !prevRight) {
          moveGrid(1, 0);
        } else if (up && !prevUp) {
          moveGrid(0, -1);
        } else if (down && !prevDown) {
          moveGrid(0, 1);
        }

        prevA = a;
        prevB = b;
        prevLB = lb;
        prevRB = rb;
        prevLeft = left;
        prevRight = right;
        prevUp = up;
        prevDown = down;
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [onClose, handleLaunch, cycleVolume, moveGrid]);

  const activeVolMeta = VOLUMES.find((v) => v.id === activeVolume) ?? VOLUMES[0];
  const selectedBest = formatTime(actBestSeconds?.[selectedConfig.act]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-4 overflow-y-auto pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isZh ? '三十幕战役选幕' : '30-Act Campaign Select'}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audio.uiClick();
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="pixel-frame w-[min(96vw,980px)] max-h-[94vh] flex flex-col gap-3 p-4 sm:p-5 text-[#f1f5f9] overflow-y-auto pointer-events-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b-2 border-[#090a0f]">
          <div className="flex items-baseline gap-3">
            <h2 className="font-pixel-display text-sm sm:text-base text-[#fde047] tracking-wide">
              {isZh ? '铁墓战役 · 三十幕选幕' : 'IRONCRYPT CAMPAIGN · 30 ACTS'}
            </h2>
            <span className="font-pixel-ui text-xs text-[#94a3b8] tabular-nums">
              {isZh
                ? `已通关 ${campaign.clearedActs.length} / 30 幕 · 已解锁至第 ${String(maxUnlocked).padStart(2, '0')} 幕`
                : `Cleared ${campaign.clearedActs.length} / 30 · Unlocked Act ${String(maxUnlocked).padStart(2, '0')}`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              audio.uiClick();
              onClose();
            }}
            className="pixel-frame-dark px-3 py-1.5 text-[10px] font-pixel-display text-[#e2c9a0] hover:text-[#fde047] cursor-pointer"
          >
            {isZh ? '关闭 (Esc)' : 'Close (Esc)'}
          </button>
        </div>

        {/* V1-Mystery-Board: 第一卷主线指引条（顶部，紧凑不抢画面） */}
        {vol1Objective && (
          <div
            data-testid="campaign-vol1-guide"
            className="pixel-frame-dark px-3 py-2 flex items-center gap-3"
          >
            <span className="font-pixel-display text-[10px] text-[#fde047] shrink-0">
              {tLang('campaign.vol1Guide', lang)}
            </span>
            <span className="font-pixel-display text-[10px] text-[#94a3b8] tabular-nums shrink-0">
              {vol1Objective.progress.cleared}/{vol1Objective.progress.total} · {vol1Objective.progress.keyItems}/{vol1Objective.progress.totalKeyItems}
            </span>
            <span className="font-pixel-ui text-[11px] text-[#e2c9a0] truncate min-w-0" title={vol1ObjHint}>
              {vol1ObjTitle}
              <span className="text-[#64748b]"> — {vol1ObjHint}</span>
            </span>
          </div>
        )}

        {/* Volume Tabs */}
        <div className="grid grid-cols-3 gap-2" role="tablist">
          {VOLUMES.map((vol) => {
            const isActive = vol.id === activeVolume;
            const [lo, hi] = vol.range;
            const volCleared = campaign.clearedActs.filter((n) => n >= lo && n <= hi).length;
            const volUnlocked = maxUnlocked >= lo;
            return (
              <button
                key={vol.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => switchVolume(vol.id)}
                className={`px-3 py-2 flex items-center justify-between gap-2 border-2 transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'weapon-slot-active text-[#fef08a]'
                    : 'pixel-frame-dark pixel-frame-hoverable text-[#cbd5e1]'
                } ${!volUnlocked ? 'opacity-65' : ''}`}
              >
                <div className="min-w-0">
                  <div
                    className="font-pixel-display text-[11px] sm:text-xs truncate"
                    style={{ color: isActive ? '#fde047' : vol.accent }}
                  >
                    {pickText(vol.label, lang)}
                  </div>
                  <div className="text-[10px] font-pixel-ui text-[#94a3b8]">
                    {pickText(vol.sub, lang)}
                  </div>
                </div>
                <span className="font-pixel-display text-[10px] text-[#e2e8f0] tabular-nums shrink-0">
                  {volCleared}/10
                </span>
              </button>
            );
          })}
        </div>

        {/* 10-Act Grid (5 cols desktop, 2 cols mobile) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {volumeActs.map((actCfg) => {
            const actNum = actCfg.act;
            const unlocked = actNum <= maxUnlocked;
            const cleared = clearedSet.has(actNum);
            const isCurrent = actNum === clampedCurrent;
            const isSelected = actNum === selectedAct;
            const bundle = BUNDLE_BY_ACT[actNum];
            const bestStr = formatTime(actBestSeconds?.[actNum]);
            const isLargeBoss = Boolean(actCfg.bossType) || bundle?.boss?.kind === 'large';
            const isHiddenBoss = Boolean(actCfg.hiddenBossType) || bundle?.boss?.kind === 'hidden';

            return (
              <button
                key={actNum}
                type="button"
                data-act-card="true"
                data-act={actNum}
                onClick={() => {
                  audio.uiClick();
                  setSelectedAct(actNum);
                }}
                onDoubleClick={() => {
                  if (unlocked) {
                    audio.uiClick();
                    onSelectAct(actNum);
                  }
                }}
                aria-pressed={isSelected}
                className={`relative flex flex-col justify-between gap-1.5 p-2.5 min-h-[96px] text-left transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde047] ${
                  isSelected
                    ? 'weapon-slot-active -translate-y-0.5'
                    : isCurrent
                      ? 'act-card-current pixel-frame-hoverable'
                      : 'pixel-frame-dark pixel-frame-hoverable'
                } ${!unlocked ? 'opacity-45' : ''}`}
              >
                {/* Top row: Act number + status */}
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className="font-pixel-display text-[10px] tabular-nums"
                    style={{
                      color: isSelected ? '#fde047' : isCurrent ? '#7dd3fc' : activeVolMeta.accent,
                    }}
                  >
                    ACT {String(actNum).padStart(2, '0')}
                  </span>

                  <div className="flex items-center gap-1">
                    {isLargeBoss && (
                      <span className="px-1 py-0.5 text-[8px] font-pixel-display bg-[#881337] text-[#fda4af] border border-[#f43f5e]">
                        BOSS
                      </span>
                    )}
                    {isHiddenBoss && (
                      <span className="px-1 py-0.5 text-[8px] font-pixel-display bg-[#0c4a6e] text-[#7dd3fc] border border-[#38bdf8]">
                        {isZh ? '隐藏' : 'HID'}
                      </span>
                    )}
                    {!unlocked && (
                      <span
                        className="text-[10px] text-[#94a3b8] font-pixel-display"
                        title={isZh ? '未解锁' : 'Locked'}
                      >
                        ✕
                      </span>
                    )}
                    {unlocked && cleared && (
                      <span
                        className="text-[11px] text-[#4ade80] font-bold leading-none"
                        title={isZh ? '已通关' : 'Cleared'}
                      >
                        ✓
                      </span>
                    )}
                  </div>
                </div>

                {/* Middle: Act Title */}
                <div className="font-pixel-ui text-xs font-semibold leading-snug text-[#f8fafc] line-clamp-2">
                  {pickText(actCfg.title, lang)}
                </div>

                {/* Bottom: Current tag / best time / floor count */}
                <div className="flex items-center justify-between gap-1 text-[10px] font-pixel-ui text-[#94a3b8] tabular-nums">
                  <span className={isCurrent ? 'text-[#7dd3fc]' : undefined}>
                    {isCurrent
                      ? isZh
                        ? '★ 当前幕'
                        : '★ Current'
                      : !unlocked
                        ? isZh
                          ? '未解锁'
                          : 'Locked'
                        : isZh
                          ? `${actCfg.floors} 幕段`
                          : `${actCfg.floors} floors`}
                  </span>
                  {bestStr && <span className="text-[#fbbf24]">{bestStr}</span>}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Act Summary + Launch CTA */}
        <div className="pixel-frame-dark px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-pixel-display text-xs"
                style={{ color: activeVolMeta.accent }}
              >
                {isZh
                  ? `第 ${String(selectedConfig.act).padStart(2, '0')} 幕 · ${selectedConfig.title.zh}`
                  : `Act ${String(selectedConfig.act).padStart(2, '0')} · ${selectedConfig.title.en}`}
              </span>
              {selectedBundle?.boss && (
                <span
                  className={`px-1.5 py-0.5 text-[9px] font-pixel-display border ${
                    selectedBundle.boss.kind === 'large'
                      ? 'bg-[#881337]/70 border-[#f43f5e] text-[#fda4af]'
                      : selectedBundle.boss.kind === 'hidden'
                        ? 'bg-[#0c4a6e]/70 border-[#38bdf8] text-[#bae6fd]'
                        : 'bg-[#2b1d13] border-[#c99762] text-[#fde68a]'
                  }`}
                >
                  {selectedBundle.boss.kind === 'hidden'
                    ? isZh
                      ? `隐藏 Boss · ${selectedBundle.boss.name.zh}`
                      : `Hidden Boss · ${selectedBundle.boss.name.en}`
                    : isZh
                      ? `幕 Boss · ${selectedBundle.boss.name.zh}`
                      : `Boss · ${selectedBundle.boss.name.en}`}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-pixel-ui text-[#cbd5e1] tabular-nums">
              <span>{pickText(activeVolMeta.label, lang)}</span>
              <span className="text-[#475569]">·</span>
              <span>
                {isZh
                  ? `幕段：${selectedConfig.floors} 段`
                  : `Stages: ${selectedConfig.floors}`}
              </span>
              <span className="text-[#475569]">·</span>
              <span className="text-[#fde047]">
                {isZh
                  ? `本幕生效继承槽：${activeSlotCap} 格`
                  : `Active Heritage Slots: ${activeSlotCap}`}
              </span>
              {selectedBest && (
                <>
                  <span className="text-[#475569]">·</span>
                  <span className="text-[#4ade80]">
                    {isZh ? `最佳 ${selectedBest}` : `Best ${selectedBest}`}
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!selectedUnlocked}
            onClick={handleLaunch}
            className={`pixel-btn px-5 py-2.5 font-pixel-display text-xs whitespace-nowrap shrink-0 ${
              selectedUnlocked
                ? 'bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] cursor-pointer'
                : 'bg-[#1f2430] text-[#64748b] cursor-not-allowed opacity-60'
            }`}
          >
            {!selectedUnlocked
              ? isZh
                ? '通关前幕解锁'
                : 'Locked'
              : selectedConfig.act === clampedCurrent
                ? isZh
                  ? `继续第 ${String(selectedConfig.act).padStart(2, '0')} 幕 (Enter)`
                  : `Continue Act ${String(selectedConfig.act).padStart(2, '0')} (Enter)`
                : isZh
                  ? `进入第 ${String(selectedConfig.act).padStart(2, '0')} 幕 (Enter)`
                  : `Enter Act ${String(selectedConfig.act).padStart(2, '0')} (Enter)`}
          </button>
        </div>

        {/* Bottom Heritage Loadout Bar (遗物继承槽 2→3 slots, 64×64 pixel icons) */}
        <div className="pixel-frame-dark p-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-pixel-display text-[11px] text-[#fde047]">
                {isZh ? '遗物继承槽 · HERITAGE LOADOUT' : 'HERITAGE LOADOUT'}
              </span>
              <span className="font-pixel-ui text-[11px] text-[#94a3b8] tabular-nums">
                {editSlotCap > activeSlotCap
                  ? isZh
                    ? `已装备 ${equippedRelics.length} / ${editSlotCap}（卷一幕次仅生效前 ${activeSlotCap} 槽，第 3 槽保留不删）`
                    : `Equipped ${equippedRelics.length} / ${editSlotCap} (Vol I uses first ${activeSlotCap}; slot 3 preserved)`
                  : isZh
                    ? `已装备 ${equippedRelics.length} / ${editSlotCap}（卷二起升至 3 槽）`
                    : `Equipped ${equippedRelics.length} / ${editSlotCap} (3 slots from Vol II)`}
              </span>
            </div>

            {inspectedRelic && (
              <div className="text-[11px] font-pixel-ui text-[#cbd5e1] truncate max-w-full sm:max-w-[52%]">
                <span
                  className="font-semibold mr-1.5"
                  style={{ color: RARITY_BORDER[inspectedRelic.rarity] }}
                >
                  [{pickText(RARITY_LABEL[inspectedRelic.rarity], lang)}]{' '}
                  {pickText(inspectedRelic.name, lang)}
                </span>
                <span className="text-[#94a3b8]">{pickText(inspectedRelic.desc, lang)}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Active Equipped Slots (editSlotCap = 2 or 3; slot 3 dimmed on Vol I acts) */}
            <div className="flex items-center gap-2 shrink-0 pr-2 sm:border-r-2 border-[#090a0f]">
              {Array.from({ length: editSlotCap }).map((_, slotIdx) => {
                const rid = equippedRelics[slotIdx];
                const def = rid ? RELIC_BY_ID[rid] : undefined;
                const inactiveInAct = slotIdx >= activeSlotCap;
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    disabled={!def}
                    onClick={() => def && handleClearSlot(def.id)}
                    onMouseEnter={() => def && setHoveredRelicId(def.id)}
                    title={
                      def
                        ? inactiveInAct
                          ? isZh
                            ? `${def.name.zh}（卷一幕次不生效，已保留供卷二+使用；点击卸下）`
                            : `${def.name.en} (inactive in Vol I, preserved for Vol II+; click to unequip)`
                          : isZh
                            ? `点击卸下：${def.name.zh}`
                            : `Click to unequip: ${def.name.en}`
                        : inactiveInAct
                          ? isZh
                            ? `继承槽 ${slotIdx + 1}（卷一幕次不生效）`
                            : `Heritage Slot ${slotIdx + 1} (inactive in Vol I)`
                          : isZh
                            ? `继承槽 ${slotIdx + 1}（空）`
                            : `Heritage Slot ${slotIdx + 1} (Empty)`
                    }
                    className={`relative w-16 h-16 flex items-center justify-center shrink-0 overflow-hidden ${
                      def
                        ? inactiveInAct
                          ? 'pixel-frame-dark border-[#475569] opacity-55 grayscale cursor-pointer'
                          : 'weapon-slot-active cursor-pointer'
                        : inactiveInAct
                          ? 'bg-[#0f131d] border-2 border-dashed border-[#334155] opacity-45 cursor-default'
                          : 'bg-[#111520] border-2 border-dashed border-[#334155] cursor-default'
                    }`}
                  >
                    {def ? (
                      <>
                        {!iconFailed[def.id] ? (
                          <img
                            src={`assets/icons/relics/${def.iconKey || def.id}.png`}
                            alt={pickText(def.name, lang)}
                            className="w-16 h-16 object-contain pixelated"
                            onError={() => setIconFailed((m) => ({ ...m, [def.id]: true }))}
                          />
                        ) : (
                          <span className="font-pixel-display text-[10px] text-[#fde047] px-1 text-center">
                            {pickText(def.name, lang).slice(0, 3)}
                          </span>
                        )}
                        <span className="absolute top-0.5 right-0.5 px-1 text-[8px] font-pixel-display bg-black/80 text-[#fca5a5] leading-tight">
                          ×
                        </span>
                        {inactiveInAct && (
                          <span className="absolute inset-x-0 bottom-0 py-0.5 text-[7px] font-pixel-display bg-black/85 text-[#94a3b8] text-center leading-tight">
                            {isZh ? '卷一不生效' : 'Vol I off'}
                          </span>
                        )}
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="font-pixel-display text-[9px] text-[#475569]">
                          {slotIdx + 1}
                        </span>
                        {inactiveInAct && (
                          <span className="text-[7px] font-pixel-ui text-[#64748b] leading-none">
                            {isZh ? '卷一禁用' : 'Vol I off'}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Available Relic Picker Strip (64×64 pixel icons) */}
            <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto pb-1">
              {uniqueAvailableRelics.length === 0 ? (
                <div className="text-xs font-pixel-ui text-[#64748b] py-4 px-2">
                  {isZh
                    ? '通关幕次并获取遗物后，可在此勾选带入下一幕。'
                    : 'Collect relics during acts to equip them for cross-act heritage.'}
                </div>
              ) : (
                uniqueAvailableRelics.map((def) => {
                  const isEquipped = equippedSet.has(def.id);
                  const borderCol = isEquipped ? '#facc15' : RARITY_BORDER[def.rarity];
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onClick={() => handleToggleRelic(def.id)}
                      onMouseEnter={() => setHoveredRelicId(def.id)}
                      onFocus={() => setHoveredRelicId(def.id)}
                      aria-pressed={isEquipped}
                      title={`${pickText(def.name, lang)} — ${pickText(def.desc, lang)}`}
                      className={`relative w-16 h-16 shrink-0 bg-[#171d29] border-2 flex items-center justify-center overflow-hidden cursor-pointer transition-transform ${
                        isEquipped
                          ? 'weapon-slot-active -translate-y-0.5'
                          : 'hover:-translate-y-0.5 opacity-90 hover:opacity-100'
                      }`}
                      style={{ borderColor: borderCol }}
                    >
                      {!iconFailed[def.id] ? (
                        <img
                          src={`assets/icons/relics/${def.iconKey || def.id}.png`}
                          alt={pickText(def.name, lang)}
                          className="w-16 h-16 object-contain pixelated"
                          onError={() => setIconFailed((m) => ({ ...m, [def.id]: true }))}
                        />
                      ) : (
                        <span className="font-pixel-display text-[9px] text-[#cbd5e1] px-1 text-center">
                          {pickText(def.name, lang).slice(0, 4)}
                        </span>
                      )}
                      {isEquipped && (
                        <span className="absolute bottom-0.5 right-0.5 px-1 text-[8px] font-pixel-display bg-[#14110f]/90 text-[#fde047] border border-[#facc15]">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer Control Hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-pixel-ui text-[#94a3b8]">
          <span>
            {isZh
              ? '方向键 / WASD / 摇杆 选幕 · 单击选中 双击进入 · Q / [ (LB) 上一卷 · ] (RB) 下一卷 · Enter (A) 进入 · Esc (B) 关闭'
              : 'Arrows / WASD / Stick: Select · Click select, double-click launch · Q/[ (LB) prev vol · ] (RB) next vol · Enter (A): Launch · Esc (B): Close'}
          </span>
          <span>
            {isZh ? '点击下方遗物图标即可装备 / 卸下' : 'Click relic icons below to equip / unequip'}
          </span>
        </div>
      </div>
    </div>
  );
};
