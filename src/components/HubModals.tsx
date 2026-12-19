import React, { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { BIOME_SHORTCUTS, getUpgradeCost, HEROES, RARITY_COLORS, UPGRADES, WEAPONS } from '../game/data';
import { BossKey, useI18n } from '../game/i18n';
import {
  CAT_ANVIL_LEVELS,
  CAT_ANVIL_MAX_LEVEL,
  CAT_ANVIL_UNLOCK_ACT,
  nextAnvilUpgradeCost,
  unlockedCatForms,
  unlockedCatSkins,
} from '../game/pet/catEvolution';
import { addConsumable, addEquipment, ownsEquipment } from '../game/inventory/equipmentManager';
import { CONSUMABLE_BY_ID, EQUIPMENT_BY_ID } from '../game/inventory/vol1Items';
import { VOL1_SANCTUARY_SHOP } from '../game/inventory/vol1LootTable';
import { HERO_SKILL_BRANCHES, heroSkillBranchOf, type HeroSkillBranchId } from '../game/heroes/skillBranches';
import {
  createWebLeaderboardStore,
  DAILY_UNLOCK_ACT,
  isDailyUnlocked,
  todayDateKey,
} from '../game/daily/dailyRun';

/** Act 09 幕间解锁军需官货架（vol-1LootTable 契约）。 */
const VOL1_SHOP_UNLOCK_ACT = 9;
import {
  LocalLeaderboardProvider,
  pickDailyFactorSet,
  type DailyFactorDef,
  type DailyLeaderboardEntry,
} from '../game/daily/factors';
import { getEntityIconDataUrl, getHeroPortraitDataUrl, getWeaponIconDataUrl } from '../game/sprites';
import { HeroId, HubModalType, MetaProgress, UpgradeId } from '../game/types';
import { CodexModal } from './CodexModal';
import { activateFocusedIn, moveNavFocus, useGamepadNav } from './useGamepadNav';

/** Module-level local daily board (localStorage store; provider is stateless). */
const dailyBoard = new LocalLeaderboardProvider(createWebLeaderboardStore());

interface HubModalsProps {
  activeModal: HubModalType;
  meta: MetaProgress;
  onClose: () => void;
  onUpdateMeta: (next: MetaProgress) => void;
  onStartBiomeRun: (startFloorIndex: number, startingCoins: number) => void;
  /** V1-B: start today's daily challenge run (engine folds factor modifiers). */
  onStartDailyRun: () => void;
  /** V1-Playtest-Fix: 墓穴之门顶部「继续战役 · 第 XX 幕」直达。 */
  onHubStartCampaignAct: (act: number) => void;
  /** V1-Playtest-Fix: 墓穴之门顶部「战役选幕」入口（App 顶层弹窗）。 */
  onHubOpenCampaignSelect: () => void;
}

const BOSS_BESTIARY: { key: BossKey; canonicalName: string; accent: string }[] = [
  { key: 'boss_warden', canonicalName: 'THE IRON WARDEN', accent: '#f59e0b' },
  { key: 'boss_archlich', canonicalName: 'CRYO ARCHLICH', accent: '#38bdf8' },
  { key: 'boss_overlord', canonicalName: 'CRIMSON OVERLORD', accent: '#f43f5e' },
];

export const HubModals: React.FC<HubModalsProps> = ({
  activeModal,
  meta,
  onClose,
  onUpdateMeta,
  onStartBiomeRun,
  onStartDailyRun,
  onHubStartCampaignAct,
  onHubOpenCampaignSelect,
}) => {
  const { t, tf, tHero, tWeapon, tUpgrade, tBiome, tBoss, tBossByName, tRarity, tWeaponKind, lang } = useI18n();
  const bodyRef = useRef<HTMLDivElement>(null);

  /* ---------------- V1-E: full gamepad + keyboard modal navigation --------
     Focus-based: d-pad/left-stick (and arrows/WASD) walk every enabled
     button in DOM order, A/Enter/Space activates, B closes. Covers 英雄台
     A/B 分支切换、誓约碑前的圣所全弹窗、每日挑战面板与 Codex（chronicle）。 */
  useGamepadNav(
    {
      onA: () => activateFocusedIn(bodyRef.current),
      onB: () => {
        audio.uiClick();
        onClose();
      },
      onUp: () => moveNavFocus(bodyRef.current, -1),
      onDown: () => moveNavFocus(bodyRef.current, 1),
      onLeft: () => moveNavFocus(bodyRef.current, -1),
      onRight: () => moveNavFocus(bodyRef.current, 1),
    },
    Boolean(activeModal),
  );

  useEffect(() => {
    if (!activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      // Capture phase + stopPropagation: keys must not leak into the paused
      // engine (Esc / arrows / Enter must not toggle pause, move or fire).
      e.stopPropagation();
      if (e.code === 'Escape') {
        e.preventDefault();
        audio.uiClick();
        onClose();
        return;
      }
      const navKeys: string[] = ['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'];
      const navKeysDown: string[] = ['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'];
      if (navKeys.includes(e.code)) {
        e.preventDefault();
        moveNavFocus(bodyRef.current, -1);
        return;
      }
      if (navKeysDown.includes(e.code)) {
        e.preventDefault();
        moveNavFocus(bodyRef.current, 1);
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        // Never steal activation from a focused control: a focused button
        // keeps its native Enter / Space activation.
        const active = document.activeElement;
        const interactive =
          active instanceof HTMLElement &&
          Boolean(active.closest('button, a, input, select, textarea, [role="button"], [role="tab"]'));
        if (interactive) return;
        e.preventDefault();
        moveNavFocus(bodyRef.current, 1); // nothing focused yet → land on first
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, activeModal]);

  if (!activeModal) return null;

  const handleBuyUpgrade = (id: UpgradeId) => {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const rank = meta.upgrades[id] || 0;
    if (rank >= def.maxRank) return;
    const cost = getUpgradeCost(def, rank);
    if (meta.soulGems < cost) return;

    audio.upgradeBuy();
    onUpdateMeta({
      ...meta,
      soulGems: meta.soulGems - cost,
      upgrades: {
        ...meta.upgrades,
        [id]: rank + 1,
      },
    });
  };

  const handleUnlockWeapon = (weaponId: string, cost: number) => {
    if (meta.unlockedWeapons.includes(weaponId)) return;
    if (meta.soulGems < cost) return;

    audio.pickupWeapon();
    onUpdateMeta({
      ...meta,
      soulGems: meta.soulGems - cost,
      unlockedWeapons: [...meta.unlockedWeapons, weaponId],
      equippedStarter: weaponId,
    });
  };

  const handleEquipStarter = (weaponId: string) => {
    if (!meta.unlockedWeapons.includes(weaponId)) return;
    audio.pickupCoin();
    onUpdateMeta({
      ...meta,
      equippedStarter: weaponId,
    });
  };

  const handleSelectHero = (heroId: HeroId) => {
    audio.pickupWeapon();
    onUpdateMeta({
      ...meta,
      selectedHero: heroId,
    });
    onClose();
  };

  /* ---------------- V1-D: 英雄台技能二选一分支（heroes/skillBranches） ---------------- */

  const handlePickHeroBranch = (heroId: HeroId, branch: HeroSkillBranchId) => {
    audio.uiClick();
    onUpdateMeta({
      ...meta,
      heroSkillChoice: { ...(meta.heroSkillChoice ?? {}), [heroId]: branch },
    });
  };

  /* ---------------- V1-A: 圣所铁砧「猫之赐福」(catEvolution.ts) ---------------- */

  const anvilLevel = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(meta.catLevel ?? 0)));
  const anvilUnlocked = meta.maxUnlockedAct >= CAT_ANVIL_UNLOCK_ACT;
  const anvilNextCost = nextAnvilUpgradeCost(anvilLevel);
  const anvilSkins = unlockedCatSkins(anvilLevel);
  const catForms = unlockedCatForms(meta.clearedActs ?? [], meta);

  const handleBuyAnvilLevel = () => {
    if (anvilNextCost === null) return;
    const nextLevel = anvilLevel + 1;
    const cost = CAT_ANVIL_LEVELS.find((l) => l.level === nextLevel)?.soulGemCost ?? anvilNextCost;
    if (meta.soulGems < cost) return;
    audio.upgradeBuy();
    onUpdateMeta({
      ...meta,
      soulGems: meta.soulGems - cost,
      catLevel: nextLevel,
    });
  };

  const handlePickCatSkin = (skinId: number) => {
    audio.uiClick();
    onUpdateMeta({ ...meta, catSkin: skinId });
  };

  const titles: Record<Exclude<HubModalType, null>, { title: string; subtitle: string }> = {
    upgrades: {
      title: t('modal.upgrades.title'),
      subtitle: t('modal.upgrades.subtitle'),
    },
    armory: {
      title: t('modal.armory.title'),
      subtitle: t('modal.armory.subtitle'),
    },
    chronicle: {
      title: t('modal.chronicle.title'),
      subtitle: t('modal.chronicle.subtitle'),
    },
    crypt_gate: {
      title: t('modal.cryptGate.title'),
      subtitle: t('modal.cryptGate.subtitle'),
    },
    heroes: {
      title: t('modal.heroes.title'),
      subtitle: t('modal.heroes.subtitle'),
    },
    daily: {
      title: lang === 'zh' ? '每日挑战' : 'Daily Challenge',
      subtitle:
        lang === 'zh'
          ? `今日因子 ${todayDateKey()} · 全体玩家相同 · 通关 Act 0${DAILY_UNLOCK_ACT} 解锁`
          : `Today's factors ${todayDateKey()} · same for everyone · unlocked by clearing Act 0${DAILY_UNLOCK_ACT}`,
    },
  };

  const headerInfo = titles[activeModal];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="pixel-frame w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#1d1a17] border-b-2 border-[#12100e]">
          <div>
            <h2 className="font-pixel-display text-sm sm:text-base text-[#fde047]">
              {headerInfo.title}
            </h2>
            <p className="text-xs text-[#94a3b8] mt-1">{headerInfo.subtitle}</p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-1.5 font-pixel-display text-xs text-[#38bdf8] tabular-nums">
              <span>{meta.soulGems}</span>
              <span className="text-[10px] text-[#94a3b8]">{t('stat.gems')}</span>
            </div>
            <button
              onClick={onClose}
              className="pixel-btn bg-[#475569] hover:bg-[#64748b] text-white font-pixel-display text-[10px] px-3 py-2 cursor-pointer"
            >
              {t('modal.close')}
            </button>
          </div>
        </div>

        {/* Body */}
        <div ref={bodyRef} className="p-5 overflow-y-auto pixel-scroll">
          {activeModal === 'upgrades' && (
            <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {UPGRADES.map((u) => {
                const rank = meta.upgrades[u.id] || 0;
                const maxed = rank >= u.maxRank;
                const cost = getUpgradeCost(u, rank);
                const canAfford = meta.soulGems >= cost;
                const uLoc = tUpgrade(u);

                return (
                  <div
                    key={u.id}
                    className="bg-[#1b1c24] border-2 border-[#101116] p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-pixel-display text-xs text-[#f8fafc]">{uLoc.name}</h3>
                        <span className="text-[11px] font-pixel-display text-[#facc15] tabular-nums">
                          {rank}/{u.maxRank}
                        </span>
                      </div>
                      <p className="text-xs text-[#94a3b8] mt-1.5 leading-relaxed">{uLoc.description}</p>
                      <div className="text-[11px] text-[#4ade80] mt-2">{uLoc.effectPerRank}</div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#2d303e]">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: u.maxRank }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`w-4 h-2.5 border border-[#0e0f14] ${
                              idx < rank ? 'bg-[#f59e0b]' : 'bg-[#2a2d3a]'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        disabled={maxed || !canAfford}
                        onClick={() => handleBuyUpgrade(u.id)}
                        className={`pixel-btn px-3 py-1.5 font-pixel-display text-[10px] whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed tabular-nums ${
                          maxed
                            ? 'bg-[#27382c] text-[#4ade80]'
                            : canAfford
                              ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white'
                              : 'bg-[#2b2e3b] text-[#94a3b8]'
                        }`}
                      >
                        {maxed ? t('modal.upgrades.maxed') : tf('modal.upgrades.cost', { cost })}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            </>
          )}

          {/* V1-A: 圣所铁砧「猫之赐福」— blessing line + skins + unlocked forms */}
          {activeModal === 'upgrades' && (
            <div className="mt-4 pt-4 border-t-2 border-[#2d303e]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-pixel-display text-xs text-[#fde047]">
                  {lang === 'zh' ? '猫之赐福 · 圣所铁砧' : 'CAT BLESSING · SANCTUARY ANVIL'}
                </h3>
                <span className="text-[10px] font-pixel-display text-[#38bdf8] tabular-nums">
                  {lang === 'zh' ? `赐福 ${anvilLevel}/${CAT_ANVIL_MAX_LEVEL}` : `Blessing ${anvilLevel}/${CAT_ANVIL_MAX_LEVEL}`}
                </span>
              </div>
              {!anvilUnlocked ? (
                <p className="text-[10px] font-pixel-ui text-[#94a3b8]">
                  {lang === 'zh'
                    ? `解锁条件：推进战役至第 ${CAT_ANVIL_UNLOCK_ACT} 幕（当前进度第 ${meta.maxUnlockedAct} 幕）。`
                    : `Unlocks at campaign Act ${CAT_ANVIL_UNLOCK_ACT} (currently Act ${meta.maxUnlockedAct}).`}
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {/* blessing levels */}
                  {CAT_ANVIL_LEVELS.map((lv) => {
                    const owned = lv.level <= anvilLevel;
                    const isNext = lv.level === anvilLevel + 1;
                    const canBuy = isNext && anvilNextCost !== null && meta.soulGems >= lv.soulGemCost;
                    return (
                      <div
                        key={lv.level}
                        className={`flex items-center justify-between gap-2 px-3 py-2 border-2 ${owned ? 'border-[#facc15]/60 bg-[#1d1a14]' : isNext ? 'border-[#2c3040] bg-[#1b1c24]' : 'border-[#101116] bg-[#14151c] opacity-65'}`}
                      >
                        <div className="min-w-0">
                          <div className="font-pixel-display text-[10px]" style={{ color: owned ? '#fde047' : '#e2c9a0' }}>
                            Lv {lv.level} · {lang === 'zh' ? lv.name.zh : lv.name.en}
                            {owned && <span className="ml-1 text-[9px] text-[#4ade80]">✓</span>}
                          </div>
                          <div className="text-[9px] font-pixel-ui text-[#94a3b8]">{lang === 'zh' ? lv.desc.zh : lv.desc.en}</div>
                        </div>
                        {isNext && (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={handleBuyAnvilLevel}
                            className={`pixel-btn px-2.5 py-1.5 text-[9px] font-pixel-display whitespace-nowrap shrink-0 tabular-nums ${
                              canBuy ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white cursor-pointer' : 'bg-[#2b2e3b] text-[#94a3b8] cursor-not-allowed'
                            }`}
                          >
                            {lv.soulGemCost} 💎
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {/* skin picker */}
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-[9px] font-pixel-display text-[#c99762]">
                      {lang === 'zh' ? '外观色：' : 'SKIN:'}
                    </span>
                    {anvilSkins.map((s) => {
                      const isActive = (meta.catSkin ?? 0) === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handlePickCatSkin(s.id)}
                          className={`px-2 py-1 text-[9px] font-pixel-display border-2 cursor-pointer ${isActive ? 'weapon-slot-active' : 'pixel-frame-dark'}`}
                          style={{ color: s.accent }}
                        >
                          {lang === 'zh' ? s.name.zh : s.name.en}
                        </button>
                      );
                    })}
                  </div>

                  {/* unlocked evolution forms (clearedActs + anvil early-shift) */}
                  <div className="text-[9px] font-pixel-ui text-[#94a3b8] mt-1">
                    {lang === 'zh'
                      ? `已解锁形态：${catForms.map((f) => f.name.zh).join(' / ')}（局内随猫等级 3/6 进化，形态随构筑自动觉醒）`
                      : `Unlocked forms: ${catForms.map((f) => f.name.en).join(' / ')} (in-run evolution at cat level 3/6, form auto-resolves from your build)`}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeModal === 'armory' && (
            <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {WEAPONS.map((w) => {
                const unlocked = meta.unlockedWeapons.includes(w.id);
                const equipped = meta.equippedStarter === w.id;
                const canAfford = meta.soulGems >= w.unlockCost;
                const iconUrl = getWeaponIconDataUrl(w.id);
                const wLoc = tWeapon(w);

                return (
                  <div
                    key={w.id}
                    className={`bg-[#1b1c24] border-2 p-3.5 flex flex-col justify-between gap-3 ${
                      equipped ? 'border-[#facc15]' : 'border-[#101116]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3
                            className="font-pixel-display text-xs"
                            style={{ color: RARITY_COLORS[w.rarity] }}
                          >
                            {wLoc.name}
                          </h3>
                          <div className="text-[11px] text-[#94a3b8] mt-0.5">
                            {tRarity(w.rarity)} · {tWeaponKind(w.kind)}
                            {wLoc.bossUnlock && !unlocked
                              ? ` · ${tf('modal.armory.bossPrefix', { boss: wLoc.bossUnlock })}`
                              : ''}
                          </div>
                        </div>
                        <div className="bg-[#121319] border border-[#2c3040] px-2.5 py-2 shrink-0 flex items-center justify-center min-w-[60px]">
                          <img
                            src={iconUrl}
                            alt={wLoc.name}
                            className={`h-6 w-auto pixelated ${unlocked ? '' : 'opacity-40 grayscale'}`}
                          />
                        </div>
                      </div>

                      <p className="text-xs text-[#cbd5e1] mt-2 leading-relaxed">{wLoc.description}</p>

                      <div className="flex items-center gap-3 mt-2.5 text-[10px] font-pixel-display text-[#94a3b8] tabular-nums">
                        <span>
                          {t('stat.dmg')} <strong className="text-white">{w.damage}</strong>
                        </span>
                        <span>
                          {t('stat.en')} <strong className="text-[#60a5fa]">{w.energyCost}</strong>
                        </span>
                        <span>
                          {t('stat.crt')} <strong className="text-[#fde047]">{w.critChance}%</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end pt-2 border-t border-[#2d303e]">
                      {unlocked ? (
                        <button
                          disabled={equipped}
                          onClick={() => handleEquipStarter(w.id)}
                          className={`pixel-btn px-3.5 py-1.5 font-pixel-display text-[10px] whitespace-nowrap cursor-pointer disabled:cursor-default ${
                            equipped
                              ? 'bg-[#27382c] text-[#4ade80]'
                              : 'bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f]'
                          }`}
                        >
                          {equipped ? t('modal.armory.equipped') : t('modal.armory.equipStarter')}
                        </button>
                      ) : (
                        <button
                          disabled={!canAfford}
                          onClick={() => handleUnlockWeapon(w.id, w.unlockCost)}
                          className={`pixel-btn px-3.5 py-1.5 font-pixel-display text-[10px] whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed tabular-nums ${
                            canAfford
                              ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white'
                              : 'bg-[#2b2e3b] text-[#94a3b8]'
                          }`}
                        >
                          {tf('modal.armory.unlock', { cost: w.unlockCost })}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* V1-B: 圣所军需官货架 — Act 09 幕间解锁，只卖消耗品（vol-1 表）。
                圣所无金币经济：按 ConsumableDef.goldCost 以魂晶结算（1:1）。 */}
            {(meta.clearedActs ?? []).includes(VOL1_SHOP_UNLOCK_ACT) && (
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="font-pixel-display text-xs text-[#c99762]">
                    {lang === 'zh' ? '军需官货架 · 消耗品' : 'Quartermaster Shelf · Consumables'}
                  </h3>
                  <span className="text-[10px] font-pixel-display text-[#94a3b8]">
                    {lang === 'zh' ? 'Act 09 幕间解锁' : 'unlocked after Act 09'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {VOL1_SANCTUARY_SHOP.map((drop) => {
                    const def = CONSUMABLE_BY_ID[drop.item.id];
                    if (!def) return null;
                    const owned = meta.inventory?.consumables?.[def.id] ?? 0;
                    const full = owned >= def.maxStack;
                    const canAfford = meta.soulGems >= def.goldCost;
                    return (
                      <div key={drop.item.id} className="bg-[#1b1c24] border-2 border-[#101116] p-3.5 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-pixel-display text-xs text-[#f8fafc]">
                              {lang === 'zh' ? def.name.zh : def.name.en}
                            </h4>
                            <span className="text-[10px] font-pixel-display text-[#38bdf8] tabular-nums">
                              {lang === 'zh' ? '持有' : 'held'} {owned}/{def.maxStack}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#94a3b8] mt-1 leading-relaxed">
                            {lang === 'zh' ? def.desc.zh : def.desc.en}
                          </p>
                        </div>
                        <div className="flex items-center justify-end pt-2 border-t border-[#2d303e]">
                          <button
                            disabled={!canAfford || full}
                            onClick={() => {
                              audio.upgradeBuy();
                              onUpdateMeta({
                                ...meta,
                                soulGems: meta.soulGems - def.goldCost,
                                inventory: addConsumable(meta.inventory, def.id, 1),
                              });
                            }}
                            className={`pixel-btn px-3.5 py-1.5 font-pixel-display text-[10px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed tabular-nums ${
                              canAfford && !full
                                ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white'
                                : 'bg-[#2b2e3b] text-[#94a3b8]'
                            }`}
                          >
                            {full
                              ? (lang === 'zh' ? '已满仓' : 'STACK FULL')
                              : `${lang === 'zh' ? '购买' : 'BUY'} ◆${def.goldCost}`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* V1-Codex: 军需官货架 · 装备 — 同一货架的 2 件头盔（灰狼誓约铁盔 /
                灰烬巡墓兜帽）。装备唯一不可重复购：已持有（含已穿戴）置灰。
                售价 = salvageSoulGems × 3，魂晶结算（本表不重复写价，见 vol1LootTable）。 */}
            {(meta.clearedActs ?? []).includes(VOL1_SHOP_UNLOCK_ACT) && (
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="font-pixel-display text-xs text-[#c99762]">
                    {lang === 'zh' ? '军需官货架 · 装备' : 'Quartermaster Shelf · Equipment'}
                  </h3>
                  <span className="text-[10px] font-pixel-display text-[#94a3b8]">
                    {lang === 'zh' ? '唯一 · 不可重复购' : 'unique · one per save'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {VOL1_SANCTUARY_SHOP.map((drop) => {
                    const def = EQUIPMENT_BY_ID[drop.item.id];
                    if (!def) return null; // consumables render in the grid above
                    const bagOwned = ownsEquipment(meta.inventory, def.id);
                    const equipped = Object.values(meta.inventory?.equipped ?? {}).includes(def.id);
                    const owned = bagOwned || equipped;
                    const price = def.salvageSoulGems * 3;
                    const canAfford = meta.soulGems >= price;
                    return (
                      <div key={drop.item.id} className="bg-[#1b1c24] border-2 border-[#101116] p-3.5 flex items-center gap-3">
                        <img
                          src={`assets/icons/inventory/${def.iconKey}.png`}
                          alt=""
                          className="w-12 h-12 shrink-0 pixelated border border-[#2c3040] bg-[#121319] object-cover"
                          onError={(ev) => { (ev.target as HTMLImageElement).style.visibility = 'hidden'; }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-pixel-display text-xs text-[#f8fafc] truncate">
                              {lang === 'zh' ? def.name.zh : def.name.en}
                            </h4>
                            <span
                              className="text-[9px] font-pixel-display shrink-0"
                              style={{ color: RARITY_COLORS[def.rarity] ?? '#94a3b8' }}
                            >
                              {def.rarity}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#94a3b8] mt-1 leading-relaxed">
                            {lang === 'zh' ? def.desc.zh : def.desc.en}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <button
                            disabled={owned || !canAfford}
                            onClick={() => {
                              audio.upgradeBuy();
                              onUpdateMeta({
                                ...meta,
                                soulGems: meta.soulGems - price,
                                inventory: addEquipment(meta.inventory, def.id),
                              });
                            }}
                            className={`pixel-btn px-3.5 py-1.5 font-pixel-display text-[10px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed tabular-nums ${
                              owned
                                ? 'bg-[#2b2e3b] text-[#94a3b8]'
                                : canAfford
                                  ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white'
                                  : 'bg-[#2b2e3b] text-[#94a3b8]'
                            }`}
                          >
                            {owned
                              ? (lang === 'zh' ? '已持有' : 'OWNED')
                              : `${lang === 'zh' ? '购买' : 'BUY'} ◆${price}`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            </>
          )}

          {activeModal === 'chronicle' && (
            <CodexModal meta={meta} lang={lang} onClose={onClose} />
          )}

          {activeModal === 'crypt_gate' && (
            <>
            {/* V1-Playtest-Fix: 圣所主门顶部续战区 — 打完 Act 01/02 后从 portal_hub
                [E] 打开本弹窗即可一键续战下一幕 / 打开三十幕选幕（保留自由地牢入口）。 */}
            {meta.currentAct >= 2 && (
              <div className="mb-4 pixel-frame-dark px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-pixel-display text-xs text-[#fde047]">
                    {lang === 'zh'
                      ? `战役进度 · 已通关 ${meta.clearedActs.length} / 30 幕`
                      : `Campaign · ${meta.clearedActs.length} / 30 acts cleared`}
                  </div>
                  <div className="text-[11px] font-pixel-ui text-[#94a3b8] mt-1">
                    {lang === 'zh'
                      ? `下一幕已解锁：第 ${String(meta.currentAct).padStart(2, '0')} 幕 — 从主门直接续战`
                      : `Next act unlocked: Act ${String(meta.currentAct).padStart(2, '0')} — continue straight from the gate`}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onHubStartCampaignAct(meta.currentAct)}
                    className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-[10px] px-4 py-2.5 cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'zh'
                      ? `▶ 继续战役 · 第 ${String(meta.currentAct).padStart(2, '0')} 幕`
                      : `▶ CAMPAIGN · ACT ${String(meta.currentAct).padStart(2, '0')}`}
                  </button>
                  <button
                    type="button"
                    onClick={onHubOpenCampaignSelect}
                    className="pixel-btn bg-[#5a3e28] hover:bg-[#7a5636] text-[#fde047] font-pixel-display text-[10px] px-3 py-2.5 cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'zh' ? '战役选幕 · 30 幕' : 'ACT SELECT · 30'}
                  </button>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {BIOME_SHORTCUTS.map((sc) => {
                const unlocked = meta.unlockedBiomes.includes(sc.biome);
                const biomeLoc = tBiome(sc.biome);
                const bossLoc = tBossByName(sc.bossName);
                return (
                  <div
                    key={sc.biome}
                    className={`bg-[#1b1c24] border-2 p-4 flex flex-col justify-between gap-4 ${
                      unlocked ? 'border-[#3c4459]' : 'border-[#14151c] opacity-70'
                    }`}
                  >
                    <div>
                      <div
                        className="font-pixel-display text-xs"
                        style={{ color: unlocked ? sc.accentColor : '#64748b' }}
                      >
                        {biomeLoc.name}
                      </div>
                      <div className="text-xs text-[#f8fafc] font-pixel-display mt-2 tabular-nums">
                        {tf('modal.cryptGate.floors', { range: sc.floorRange })}
                      </div>
                      <div className="text-xs text-[#94a3b8] mt-2">
                        {tf('modal.cryptGate.boss', { boss: bossLoc.name })}
                      </div>
                      {sc.startingCoins > 0 ? (
                        <div className="text-[11px] text-[#fde047] mt-2">
                          {tf('modal.cryptGate.stipend', { coins: sc.startingCoins })}
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#cbd5e1] mt-2">
                          {t('modal.cryptGate.classic')}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#2d303e]">
                      {unlocked ? (
                        <button
                          onClick={() => onStartBiomeRun(sc.startFloorIndex, sc.startingCoins)}
                          className="pixel-btn w-full bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-[10px] py-2.5 cursor-pointer"
                        >
                          {tf('modal.cryptGate.enter', { floor: sc.floorRange.split(' ')[0] })}
                        </button>
                      ) : (
                        <div className="text-[10px] text-[#94a3b8] leading-relaxed">
                          {tf('modal.cryptGate.locked', { hint: biomeLoc.unlockHint })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            </>
          )}

          {activeModal === 'heroes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {HEROES.map((hero) => {
                const selected = meta.selectedHero === hero.id;
                const loc = tHero(hero);
                // V1-D: 当前生效分支（absent → A）
                const activeBranch = heroSkillBranchOf(meta.heroSkillChoice, hero.id);
                const activeSkill = HERO_SKILL_BRANCHES[hero.id][activeBranch];
                const zh = lang === 'zh';
                return (
                  <div
                    key={hero.id}
                    className={`bg-[#1a1c26] border-2 p-3.5 flex flex-col justify-between gap-3 ${
                      selected ? 'border-[#facc15]' : 'border-[#2f3548]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-16 h-16 bg-[#10121a] border-2 shrink-0 overflow-hidden"
                        style={{ borderColor: hero.accentColor }}
                      >
                        <img
                          src={getHeroPortraitDataUrl(hero.id)}
                          alt={loc.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover pixelated"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className="font-pixel-display text-xs"
                            style={{ color: hero.accentColor }}
                          >
                            {loc.name}
                          </span>
                          <span className="text-[11px] text-[#94a3b8]">{loc.title}</span>
                        </div>

                        <div className="text-[10px] font-pixel-display text-[#e2e8f0] mt-1 tabular-nums">
                          {t('stat.hp')} {hero.baseHp} · {t('stat.shd')} {hero.baseShield} · {t('stat.en')} {hero.baseEnergy} · {t('stat.spd')} {hero.baseSpeed}
                        </div>

                        <p className="text-[11px] text-[#94a3b8] mt-1.5 leading-snug">
                          {loc.appearanceNote}
                        </p>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#cbd5e1] leading-snug space-y-1 border-t border-[#292d3d] pt-2">
                      <div>
                        <span className="text-[#fde047] font-semibold">
                          {tf('title.skillPrefix', { name: zh ? activeSkill.name.zh : activeSkill.name.en })}
                        </span>{' '}
                        {zh ? activeSkill.desc.zh : activeSkill.desc.en}
                      </div>
                      <div className="text-[#94a3b8]">
                        <span className="text-[#e2e8f0]">
                          {tf('title.traitPrefix', { name: loc.traitName })}
                        </span>{' '}
                        {loc.traitDesc}
                      </div>
                    </div>

                    {/* V1-D: 技能二选一分支切换（写入 meta.heroSkillChoice） */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['a', 'b'] as const).map((br) => {
                        const def = HERO_SKILL_BRANCHES[hero.id][br];
                        const active = activeBranch === br;
                        return (
                          <button
                            key={br}
                            onClick={() => handlePickHeroBranch(hero.id, br)}
                            title={zh ? def.desc.zh : def.desc.en}
                            className={`pixel-btn py-1.5 px-1 font-pixel-display text-[9px] cursor-pointer text-left leading-tight break-words line-clamp-2 ${
                              active
                                ? 'bg-[#2a3040] text-[#fde047] border-[#facc15]'
                                : 'bg-[#12141c] text-[#94a3b8] border-[#2f3548] hover:text-[#e2e8f0]'
                            }`}
                          >
                            {br === 'b' ? '★ ' : ''}{zh ? def.name.zh : def.name.en}
                            {' '}
                            <span className="tabular-nums opacity-75">{def.cooldown.toFixed(1)}s</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => handleSelectHero(hero.id)}
                      className={`pixel-btn w-full py-2 font-pixel-display text-[10px] cursor-pointer ${
                        selected
                          ? 'bg-[#2a3040] text-[#fde047]'
                          : 'bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f]'
                      }`}
                    >
                      {selected ? t('modal.heroes.active') : tf('modal.heroes.select', { hero: loc.name })}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* V1-B: 每日挑战 — 当日 3 因子 + 倍率 + 本地榜（Act 03 通关解锁） */}
          {activeModal === 'daily' && (
            <DailyChallengePanel meta={meta} onStartDailyRun={onStartDailyRun} onClose={onClose} />
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* V1-B: 每日挑战面板（当日 3 因子 + 本地榜 + 开始按钮）                 */
/* ------------------------------------------------------------------ */

const DailyFactorCard: React.FC<{ factor: DailyFactorDef; lang: string }> = ({ factor, lang }) => {
  const polarityColor = factor.polarity === 'buff' ? '#4ade80' : factor.polarity === 'debuff' ? '#f87171' : '#c4b5fd';
  const polarityLabel = lang === 'zh'
    ? (factor.polarity === 'buff' ? '增益' : factor.polarity === 'debuff' ? '减益' : '特殊')
    : (factor.polarity === 'buff' ? 'BUFF' : factor.polarity === 'debuff' ? 'HEX' : 'TWIST');
  return (
    <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-pixel-display text-xs" style={{ color: polarityColor }}>
          {lang === 'zh' ? factor.name.zh : factor.name.en}
        </span>
        <span
          className="text-[9px] font-pixel-display px-1.5 py-0.5 border"
          style={{ color: polarityColor, borderColor: polarityColor }}
        >
          {polarityLabel}
        </span>
      </div>
      <p className="text-[11px] text-[#94a3b8] mt-1.5 leading-relaxed">
        {lang === 'zh' ? factor.desc.zh : factor.desc.en}
      </p>
      <div className="text-[10px] font-pixel-display text-[#fde047] mt-2 tabular-nums">
        {lang === 'zh' ? '积分倍率' : 'Score'} ×{factor.scoreMult.toFixed(2)}
      </div>
    </div>
  );
};

const DailyChallengePanel: React.FC<{
  meta: MetaProgress;
  onStartDailyRun: () => void;
  onClose: () => void;
}> = ({ meta, onStartDailyRun, onClose }) => {
  const { lang } = useI18n();
  const dateKey = todayDateKey();
  const unlocked = isDailyUnlocked(meta);
  const set = pickDailyFactorSet(dateKey);
  const [board, setBoard] = useState<DailyLeaderboardEntry[]>([]);

  useEffect(() => {
    let alive = true;
    void dailyBoard.listDaily(dateKey).then((entries) => {
      if (alive) setBoard(entries.slice(0, 5));
    });
    return () => {
      alive = false;
    };
  }, [dateKey]);

  if (!unlocked) {
    return (
      <div className="text-center py-10">
        <div className="font-pixel-display text-sm text-[#fde047]">
          {lang === 'zh' ? '🔒 每日挑战尚未解锁' : '🔒 Daily Challenge Locked'}
        </div>
        <p className="text-xs text-[#94a8b8] mt-3 leading-relaxed">
          {lang === 'zh'
            ? `通关战役 Act 0${DAILY_UNLOCK_ACT} 后解锁。`
            : `Clear campaign Act 0${DAILY_UNLOCK_ACT} to unlock.`}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="font-pixel-display text-[10px] text-[#38bdf8] tabular-nums">{dateKey} (UTC)</div>
        <div className="font-pixel-display text-[11px] text-[#fde047] tabular-nums">
          {lang === 'zh' ? '总倍率' : 'Total'} ×{set.scoreMult.toFixed(2)}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {set.factors.map((f) => (
          <DailyFactorCard key={f.id} factor={f} lang={lang} />
        ))}
      </div>

      {board.length > 0 && (
        <div className="border border-[#2d303e]">
          <div className="px-3 py-1.5 bg-[#14151d] font-pixel-display text-[9px] text-[#94a3b8]">
            {lang === 'zh' ? '今日本地榜 · 前 5' : 'Today — Local Top 5'}
          </div>
          {board.map((e, i) => (
            <div key={e.achievedAt} className="flex items-center justify-between px-3 py-1 text-[10px] font-pixel-display border-t border-[#1d1f2b] tabular-nums">
              <span className="text-[#94a3b8]">#{i + 1}</span>
              <span className="text-[#fde047]">{e.score.toLocaleString()}</span>
              <span className="text-[#64748b]">
                {lang === 'zh' ? `击杀 ${e.kills}` : `${e.kills} kills`}
              </span>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={() => {
          audio.roomClear();
          onStartDailyRun();
          onClose();
        }}
        className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-xs px-6 py-2.5 cursor-pointer self-center"
      >
        {lang === 'zh' ? '▶ 开始今日挑战' : '▶ Start Today\'s Run'}
      </button>
    </div>
  );
};
