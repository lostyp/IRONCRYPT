import React from 'react';
import { audio } from '../game/audio';
import { BIOME_SHORTCUTS, getUpgradeCost, HEROES, RARITY_COLORS, UPGRADES, WEAPONS } from '../game/data';
import { BossKey, useI18n } from '../game/i18n';
import { getEntityIconDataUrl, getHeroPortraitDataUrl, getWeaponIconDataUrl } from '../game/sprites';
import { HeroId, HubModalType, MetaProgress, UpgradeId } from '../game/types';

interface HubModalsProps {
  activeModal: HubModalType;
  meta: MetaProgress;
  onClose: () => void;
  onUpdateMeta: (next: MetaProgress) => void;
  onStartBiomeRun: (startFloorIndex: number, startingCoins: number) => void;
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
}) => {
  const { t, tf, tHero, tWeapon, tUpgrade, tBiome, tBoss, tBossByName, tRarity, tWeaponKind } = useI18n();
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
        <div className="p-5 overflow-y-auto pixel-scroll">
          {activeModal === 'upgrades' && (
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
          )}

          {activeModal === 'armory' && (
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
          )}

          {activeModal === 'chronicle' && (
            <div className="flex flex-col gap-5">
              {/* Lifetime Summary Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
                  <div className="text-[10px] text-[#94a3b8]">{t('modal.chronicle.bestFloor')}</div>
                  <div className="font-pixel-display text-sm text-[#fde047] mt-1.5">{meta.bestFloor}</div>
                </div>
                <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
                  <div className="text-[10px] text-[#94a3b8]">{t('modal.chronicle.totalRuns')}</div>
                  <div className="font-pixel-display text-sm text-[#f8fafc] mt-1.5">{meta.totalRuns}</div>
                </div>
                <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
                  <div className="text-[10px] text-[#94a3b8]">{t('modal.chronicle.foesSlain')}</div>
                  <div className="font-pixel-display text-sm text-[#fb923c] mt-1.5">{meta.totalKills}</div>
                </div>
                <div className="bg-[#1b1c24] border-2 border-[#101116] p-3">
                  <div className="text-[10px] text-[#94a3b8]">{t('modal.chronicle.armory')}</div>
                  <div className="font-pixel-display text-sm text-[#38bdf8] mt-1.5">
                    {meta.unlockedWeapons.length}/10
                  </div>
                </div>
              </div>

              {/* Boss Bestiary */}
              <div>
                <h3 className="font-pixel-display text-xs text-[#cbd5e1] mb-3">
                  {t('modal.chronicle.guardians')}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {BOSS_BESTIARY.map((boss) => {
                    const slain = meta.bossesDefeated.includes(boss.canonicalName);
                    const bLoc = tBoss(boss.key);
                    return (
                      <div
                        key={boss.key}
                        className="bg-[#1b1c24] border-2 border-[#101116] p-3.5 flex flex-col items-center text-center gap-2.5"
                      >
                        <div className="bg-[#121319] border border-[#2c3040] p-3 w-full flex items-center justify-center">
                          <img
                            src={getEntityIconDataUrl(boss.key)}
                            alt={bLoc.name}
                            className={`w-16 h-16 pixelated object-contain ${
                              slain ? '' : 'opacity-45 grayscale'
                            }`}
                          />
                        </div>
                        <div
                          className="font-pixel-display text-[10px]"
                          style={{ color: slain ? boss.accent : '#94a3b8' }}
                        >
                          {bLoc.name}
                        </div>
                        <div className="text-[11px] text-[#94a3b8]">{bLoc.biomeLine}</div>
                        <div className="text-[11px] text-[#cbd5e1] leading-snug">{bLoc.reward}</div>
                        <div
                          className={`text-[10px] font-pixel-display mt-auto pt-1 ${
                            slain ? 'text-[#4ade80]' : 'text-[#64748b]'
                          }`}
                        >
                          {slain ? t('modal.chronicle.defeated') : t('modal.chronicle.undiscovered')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeModal === 'crypt_gate' && (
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
          )}

          {activeModal === 'heroes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {HEROES.map((hero) => {
                const selected = meta.selectedHero === hero.id;
                const loc = tHero(hero);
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
                          {tf('title.skillPrefix', { name: loc.skillName })}
                        </span>{' '}
                        {loc.skillDesc}
                      </div>
                      <div className="text-[#94a3b8]">
                        <span className="text-[#e2e8f0]">
                          {tf('title.traitPrefix', { name: loc.traitName })}
                        </span>{' '}
                        {loc.traitDesc}
                      </div>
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
        </div>
      </div>
    </div>
  );
};
