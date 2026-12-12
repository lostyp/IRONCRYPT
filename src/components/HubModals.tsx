import React from 'react';
import { audio } from '../game/audio';
import { getUpgradeCost, RARITY_COLORS, UPGRADES, WEAPONS } from '../game/data';
import { getWeaponIconDataUrl } from '../game/sprites';
import { MetaProgress, UpgradeId } from '../game/types';

interface HubModalsProps {
  activeModal: 'upgrades' | 'armory' | null;
  meta: MetaProgress;
  onClose: () => void;
  onUpdateMeta: (next: MetaProgress) => void;
}

export const HubModals: React.FC<HubModalsProps> = ({ activeModal, meta, onClose, onUpdateMeta }) => {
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

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="pixel-frame w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#1d1a17] border-b-2 border-[#12100e]">
          <div>
            <h2 className="font-pixel-display text-sm sm:text-base text-[#fde047]">
              {activeModal === 'upgrades' ? 'UPGRADE ANVIL' : 'WEAPON ARMORY'}
            </h2>
            <p className="text-xs text-[#94a3b8] mt-1">
              {activeModal === 'upgrades'
                ? 'Permanent character enhancements that persist across all runs'
                : 'Unlock weapons with Soul Gems or Boss kills, and equip your starting firearm'}
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-1.5 font-pixel-display text-xs text-[#38bdf8] tabular-nums">
              <span>{meta.soulGems}</span>
              <span className="text-[10px] text-[#94a3b8]">GEMS</span>
            </div>
            <button
              onClick={onClose}
              className="pixel-btn bg-[#475569] hover:bg-[#64748b] text-white font-pixel-display text-[10px] px-3 py-2 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto pixel-scroll">
          {activeModal === 'upgrades' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {UPGRADES.map((u) => {
                const rank = meta.upgrades[u.id] || 0;
                const maxed = rank >= u.maxRank;
                const cost = getUpgradeCost(u, rank);
                const canAfford = meta.soulGems >= cost;

                return (
                  <div
                    key={u.id}
                    className="bg-[#1b1c24] border-2 border-[#101116] p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-pixel-display text-xs text-[#f8fafc]">{u.name}</h3>
                        <span className="text-[11px] font-pixel-display text-[#facc15] tabular-nums">
                          {rank}/{u.maxRank}
                        </span>
                      </div>
                      <p className="text-xs text-[#94a3b8] mt-1.5 leading-relaxed">{u.description}</p>
                      <div className="text-[11px] text-[#4ade80] mt-2">{u.effectPerRank}</div>
                    </div>

                    {/* Rank pips + Buy button */}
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
                        {maxed ? 'MAXED' : `${cost} GEMS`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {WEAPONS.map((w) => {
                const unlocked = meta.unlockedWeapons.includes(w.id);
                const equipped = meta.equippedStarter === w.id;
                const canAfford = meta.soulGems >= w.unlockCost;
                const iconUrl = getWeaponIconDataUrl(w.id);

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
                          <div className="flex items-center gap-2">
                            <h3
                              className="font-pixel-display text-xs"
                              style={{ color: RARITY_COLORS[w.rarity] }}
                            >
                              {w.name}
                            </h3>
                          </div>
                          <div className="text-[11px] text-[#94a3b8] mt-0.5 capitalize">
                            {w.rarity} · {w.kind}
                            {w.bossUnlock && !unlocked ? ` · Boss: ${w.bossUnlock}` : ''}
                          </div>
                        </div>
                        <div className="bg-[#121319] border border-[#2c3040] px-2.5 py-2 shrink-0 flex items-center justify-center min-w-[60px]">
                          <img
                            src={iconUrl}
                            alt={w.name}
                            className={`h-6 w-auto pixelated ${unlocked ? '' : 'opacity-40 grayscale'}`}
                          />
                        </div>
                      </div>

                      <p className="text-xs text-[#cbd5e1] mt-2 leading-relaxed">{w.description}</p>

                      {/* Stat strip */}
                      <div className="flex items-center gap-3 mt-2.5 text-[10px] font-pixel-display text-[#94a3b8] tabular-nums">
                        <span>DMG <strong className="text-white">{w.damage}</strong></span>
                        <span>EN <strong className="text-[#60a5fa]">{w.energyCost}</strong></span>
                        <span>CRT <strong className="text-[#fde047]">{w.critChance}%</strong></span>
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
                          {equipped ? 'EQUIPPED' : 'EQUIP STARTER'}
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
                          UNLOCK · {w.unlockCost} GEMS
                        </button>
                      )}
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
};
