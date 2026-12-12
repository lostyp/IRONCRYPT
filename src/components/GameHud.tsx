import React from 'react';
import { RARITY_COLORS } from '../game/data';
import { getWeaponIconDataUrl } from '../game/sprites';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onSwapWeapon: (idx?: number) => void;
  onOpenModal: (modal: 'upgrades' | 'armory') => void;
  onEnterDungeon: () => void;
  onInteract: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
  onSwapWeapon,
  onOpenModal,
  onEnterDungeon,
  onInteract,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none p-3 sm:p-4 flex flex-col justify-between">
      {/* TOP BAR ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Retro Bronze Framed Vitals Box (inspired by reference images) */}
        <div className="pixel-frame px-2.5 py-2 w-[210px] sm:w-[232px] shrink-0">
          {/* HP Bar */}
          <div className="flex items-center gap-2 mb-1.5">
            <svg viewBox="0 0 12 12" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path d="M2 2h3v1h2V2h3v1h1v3h-1v1H9v1H8v1H7v1H5V9H4V8H3V7H2V6H1V3h1V2z" fill="#14110f" />
              <path d="M2 3h3v1h2V3h3v3H9v1H8v1H7v1H5V8H4V7H3V6H2V3z" fill="#dc2626" />
              <rect x="3" y="4" width="1" height="1" fill="#fca5a5" />
            </svg>
            <div className="relative flex-1 h-4 bg-[#171412] border-2 border-[#100e0c] overflow-hidden">
              <div
                className="h-full bg-[#c93b3b] transition-[width] duration-150"
                style={{ width: `${hpPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-pixel-display text-white drop-shadow-[1px_1px_0_#000] tabular-nums">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
          </div>

          {/* Shield Bar */}
          <div className="flex items-center gap-2 mb-1.5">
            <svg viewBox="0 0 12 12" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path d="M2 1h8v5H9v2H8v1H7v1H5V9H4V8H3V6H2V1z" fill="#14110f" />
              <path d="M3 2h6v4H8v1H7v1H5V7H4V6H3V2z" fill="#94a3b8" />
              <rect x="4" y="3" width="2" height="2" fill="#e2e8f0" />
            </svg>
            <div className="relative flex-1 h-4 bg-[#171412] border-2 border-[#100e0c] overflow-hidden">
              <div
                className="h-full bg-[#8f96a3] transition-[width] duration-150"
                style={{ width: `${shieldPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-pixel-display text-white drop-shadow-[1px_1px_0_#000] tabular-nums">
                {hud.shield}/{hud.maxShield}
              </span>
            </div>
          </div>

          {/* Energy Bar */}
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 12 12" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path d="M5 1h2v1h1v1h1v1h1v2H9v1H8v1H7v1H5V8H4V7H3V6H2V4h1V3h1V2h1V1z" fill="#14110f" />
              <path d="M5 2h2v1h1v1h1v2H8v1H7v1H5V7H4V6H3V4h1V3h1V2z" fill="#3b82f6" />
              <rect x="5" y="3" width="1" height="2" fill="#bfdbfe" />
            </svg>
            <div className="relative flex-1 h-4 bg-[#171412] border-2 border-[#100e0c] overflow-hidden">
              <div
                className="h-full bg-[#3b6fd8] transition-[width] duration-150"
                style={{ width: `${energyPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-pixel-display text-white drop-shadow-[1px_1px_0_#000] tabular-nums">
                {hud.energy}/{hud.maxEnergy}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center: Boss Health Bar OR Floor Banner */}
        <div className="flex-1 flex flex-col items-center max-w-md mx-auto">
          {hud.boss && (
            <div className="w-full pixel-frame-dark px-3 py-2">
              <div className="flex items-center justify-between mb-1">
                <span className="font-pixel-display text-[10px] sm:text-xs text-[#f87171] tracking-wide truncate">
                  {hud.boss.name}
                </span>
                <span className="font-pixel-display text-[9px] text-[#e2e8f0] tabular-nums shrink-0 ml-2">
                  {hud.boss.enraged ? 'ENRAGED · ' : ''}
                  {Math.ceil(hud.boss.hp)}/{hud.boss.maxHp}
                </span>
              </div>
              <div className="w-full h-3.5 bg-[#110d10] border-2 border-[#09080a] overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-100 ${
                    hud.boss.enraged ? 'bg-[#ef4444]' : 'bg-[#dc2626]'
                  }`}
                  style={{ width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hud.bannerText && !hud.boss && (
            <div className="mt-2 pixel-frame-dark px-5 py-2.5 text-center">
              <div className="font-pixel-display text-xs sm:text-sm text-[#fde047] tracking-wider">
                {hud.bannerText}
              </div>
              {hud.bannerSubtext && (
                <div className="text-[11px] text-[#cbd5e1] mt-1">{hud.bannerSubtext}</div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Currency, Sound/Pause buttons, Minimap & Floor Label */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          <div className="flex items-center gap-2 pointer-events-auto">
            {/* Soul Gems */}
            <div className="pixel-frame-dark px-2.5 py-1.5 flex items-center gap-1.5" title="Permanent Soul Gems">
              <svg viewBox="0 0 10 10" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                <path d="M4 1h2v1h1v1h1v2H7v2H6v1H4V7H3V5H2V3h1V2h1V1z" fill="#38bdf8" />
                <rect x="4" y="2" width="1" height="2" fill="#e0f2fe" />
              </svg>
              <span className="font-pixel-display text-[10px] text-[#7dd3fc] tabular-nums">
                {hud.totalGems}
              </span>
            </div>

            {/* Run Coins */}
            {hud.mode === 'PLAYING' && (
              <div className="pixel-frame-dark px-2.5 py-1.5 flex items-center gap-1.5" title="Dungeon Gold Coins">
                <svg viewBox="0 0 10 10" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                  <rect x="2" y="1" width="6" height="8" fill="#facc15" />
                  <rect x="1" y="2" width="8" height="6" fill="#facc15" />
                  <rect x="3" y="2" width="2" height="2" fill="#fef9c3" />
                </svg>
                <span className="font-pixel-display text-[10px] text-[#fde047] tabular-nums">
                  {hud.coins}
                </span>
              </div>
            )}

            {/* Sound Mute Button */}
            <button
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="pixel-btn bg-[#3c342c] hover:bg-[#52473c] text-[#f1f5f9] w-10 h-10 flex items-center justify-center cursor-pointer"
            >
              {muted ? (
                <svg viewBox="0 0 16 16" className="w-4 h-4 fill-current">
                  <path d="M2 6h3l4-3v10l-4-3H2V6zm9.5 0.5L13 8l1.5-1.5 1 1L14 9l1.5 1.5-1 1L13 10l-1.5 1.5-1-1L12 9l-1.5-1.5 1-1z" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" className="w-4 h-4 fill-current">
                  <path d="M2 6h3l4-3v10l-4-3H2V6zm9-1h1.5v6H11V5zm2.5-2H15v10h-1.5V3z" />
                </svg>
              )}
            </button>

            {/* Pause Button */}
            <button
              onClick={onPause}
              aria-label="Pause game"
              title="Pause (Esc)"
              className="pixel-btn bg-[#5c4f3e] hover:bg-[#74634e] text-[#f8fafc] w-10 h-10 flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 14 14" className="w-4 h-4 fill-current">
                <rect x="3" y="2" width="3" height="10" />
                <rect x="8" y="2" width="3" height="10" />
              </svg>
            </button>
          </div>

          {/* Pixel Minimap (Dungeon mode only) */}
          {hud.mode === 'PLAYING' && hud.minimap.length > 0 && (
            <div className="flex flex-col items-end gap-1">
              <div className="bg-[#121318]/80 border-2 border-[#2e313d] p-2">
                <MinimapGrid rooms={hud.minimap} />
              </div>
              <div className="font-pixel-display text-xs text-[#f8fafc] drop-shadow-[2px_2px_0_#000] tabular-nums">
                {hud.floorLabel}
              </div>
            </div>
          )}

          {/* Hub Quick Station Actions */}
          {hud.mode === 'HUB' && (
            <div className="flex flex-col items-end gap-1.5 pointer-events-auto mt-1">
              <div className="font-pixel-display text-[10px] text-[#fde047] drop-shadow-[2px_2px_0_#000]">
                SANCTUARY HUB
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onOpenModal('upgrades')}
                  className="pixel-btn bg-[#2b303c] hover:bg-[#3a4152] text-[#f8fafc] text-[10px] font-pixel-ui px-3 py-2 whitespace-nowrap cursor-pointer"
                >
                  Upgrades
                </button>
                <button
                  onClick={() => onOpenModal('armory')}
                  className="pixel-btn bg-[#2b303c] hover:bg-[#3a4152] text-[#f8fafc] text-[10px] font-pixel-ui px-3 py-2 whitespace-nowrap cursor-pointer"
                >
                  Armory
                </button>
                <button
                  onClick={onEnterDungeon}
                  className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] text-[10px] font-pixel-display px-3 py-2 whitespace-nowrap cursor-pointer"
                >
                  Enter Crypt
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM BAR ROW */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Dash cooldown & subtle controls */}
        <div className="flex items-center gap-2.5">
          <div className="pixel-frame-dark px-3 py-2 flex items-center gap-2">
            <span className="font-pixel-display text-[9px] text-[#94a3b8]">DASH</span>
            <div className="w-16 h-2.5 bg-[#0f1015] border border-[#2b2f3d] overflow-hidden">
              <div
                className={`h-full ${hud.dashCooldownRatio <= 0.01 ? 'bg-[#4ade80]' : 'bg-[#38bdf8]'}`}
                style={{ width: `${Math.round((1 - hud.dashCooldownRatio) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-[#cbd5e1] font-pixel-ui">SPACE</span>
          </div>
        </div>

        {/* Bottom-Center: Ground Weapon Inspect Strip (homage to Image 1!) OR Interact Prompt */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
          {hud.interactPrompt && (
            <button
              onClick={onInteract}
              className={`pixel-btn px-3.5 py-1.5 text-[10px] font-pixel-display flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                hud.interactPrompt.canAfford === false
                  ? 'bg-[#451a1a] text-[#fca5a5]'
                  : 'bg-[#2a2f3d] hover:bg-[#373e50] text-[#fde047]'
              }`}
            >
              <span className="text-white">[E]</span>
              <span>{hud.interactPrompt.label}</span>
              {hud.interactPrompt.price ? (
                <span className="text-[#facc15] tabular-nums">{hud.interactPrompt.price}G</span>
              ) : null}
            </button>
          )}

          {hud.groundWeapon && (
            <div className="pixel-frame-dark px-4 py-1.5 flex items-center gap-4 text-[11px] font-pixel-display tabular-nums">
              <span className="flex items-center gap-1 text-[#f8fafc]" title="Damage">
                <span className="text-[#fb923c]">DMG</span> {hud.groundWeapon.weapon.damage}
              </span>
              <span className="flex items-center gap-1 text-[#7dd3fc]" title="Energy Cost">
                <span className="text-[#38bdf8]">EN</span> {hud.groundWeapon.weapon.energyCost}
              </span>
              <span className="flex items-center gap-1 text-[#fde047]" title="Critical Chance">
                <span className="text-[#facc15]">CRT</span> {hud.groundWeapon.weapon.critChance}%
              </span>
              <span className="flex items-center gap-1 text-[#cbd5e1]" title="Spread">
                <span className="text-[#f87171]">SPR</span> {hud.groundWeapon.weapon.spread}
              </span>
            </div>
          )}
        </div>

        {/* Bottom-Right: Equipped Weapons (Primary & Secondary) */}
        <div className="flex items-end gap-2 pointer-events-auto shrink-0">
          {hud.weapons.map((w, idx) => {
            const active = idx === hud.activeWeaponIdx;
            const iconUrl = getWeaponIconDataUrl(w.id);
            return (
              <button
                key={`${w.id}-${idx}`}
                onClick={() => onSwapWeapon(idx)}
                className={`pixel-frame-dark px-2.5 py-1.5 flex flex-col items-center gap-1 cursor-pointer transition-transform ${
                  active ? 'ring-2 ring-[#facc15] -translate-y-0.5' : 'opacity-70 hover:opacity-100'
                }`}
                title={`${w.name} (${w.energyCost} Energy) — Press ${idx + 1} or Q`}
              >
                <div className="flex items-center justify-between w-full gap-2 text-[9px] font-pixel-display">
                  <span className="text-[#94a3b8]">{idx + 1}</span>
                  <span className="text-[#60a5fa] tabular-nums">{w.energyCost}</span>
                </div>
                <img
                  src={iconUrl}
                  alt={w.name}
                  className="h-6 w-auto pixelated object-contain"
                />
                <span
                  className="text-[9px] font-pixel-ui truncate max-w-[92px]"
                  style={{ color: RARITY_COLORS[w.rarity] }}
                >
                  {w.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const MinimapGrid: React.FC<{ rooms: HudSnapshot['minimap'] }> = ({ rooms }) => {
  const cell = 14;
  const gap = 5;
  const step = cell + gap;

  const maxGx = Math.max(0, ...rooms.map((r) => r.gx));
  const maxGy = Math.max(0, ...rooms.map((r) => r.gy));
  const width = (maxGx + 1) * step - gap + 6;
  const height = (maxGy + 1) * step - gap + 6;

  return (
    <svg width={width} height={height} className="block">
      {/* Corridors */}
      {rooms.map((r) =>
        r.connections.map((c, idx) => (
          <line
            key={`${r.id}-c-${idx}`}
            x1={3 + r.gx * step + cell / 2}
            y1={3 + r.gy * step + cell / 2}
            x2={3 + c.gx * step + cell / 2}
            y2={3 + c.gy * step + cell / 2}
            stroke="#64748b"
            strokeWidth={3}
          />
        ))
      )}

      {/* Room squares */}
      {rooms.map((r) => {
        const x = 3 + r.gx * step;
        const y = 3 + r.gy * step;
        let fill = '#475569';
        if (r.current) fill = '#ffffff';
        else if (r.type === 'start') fill = '#4ade80';
        else if (r.type === 'treasure') fill = '#f59e0b';
        else if (r.type === 'merchant') fill = '#eab308';
        else if (r.type === 'boss') fill = '#ef4444';
        else if (r.type === 'portal') fill = '#38bdf8';
        else if (r.cleared) fill = '#94a3b8';

        return (
          <g key={r.id}>
            <rect
              x={x}
              y={y}
              width={cell}
              height={cell}
              fill={fill}
              stroke="#0f1117"
              strokeWidth={1.5}
            />
            {r.type === 'boss' && (
              <rect x={x + 4} y={y + 4} width={6} height={6} fill="#14110f" />
            )}
            {r.type === 'treasure' && !r.current && (
              <rect x={x + 4} y={y + 5} width={6} height={4} fill="#fef08a" />
            )}
          </g>
        );
      })}
    </svg>
  );
};
