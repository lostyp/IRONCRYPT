import React from 'react';
import { RunSummary } from '../game/types';

interface PauseModalProps {
  mode: 'HUB' | 'PLAYING';
  onResume: () => void;
  onRestart: () => void;
  onReturnHub: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  mode,
  onResume,
  onRestart,
  onReturnHub,
  onReturnTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="pixel-frame w-full max-w-sm p-6 flex flex-col items-center gap-5">
        <h2 className="font-pixel-display text-lg text-[#fde047] tracking-wider">PAUSED</h2>

        <div className="w-full flex flex-col gap-3">
          <button
            onClick={onResume}
            className="pixel-btn w-full bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-xs py-3 cursor-pointer"
          >
            Resume
          </button>

          {mode === 'PLAYING' && (
            <>
              <button
                onClick={onRestart}
                className="pixel-btn w-full bg-[#2b303c] hover:bg-[#3a4152] text-[#f8fafc] font-pixel-display text-xs py-3 cursor-pointer"
              >
                Restart Run
              </button>
              <button
                onClick={onReturnHub}
                className="pixel-btn w-full bg-[#2b303c] hover:bg-[#3a4152] text-[#7dd3fc] font-pixel-display text-xs py-3 cursor-pointer"
              >
                Sanctuary Hub
              </button>
            </>
          )}

          <button
            onClick={onReturnTitle}
            className="pixel-btn w-full bg-[#1f212a] hover:bg-[#2d303d] text-[#94a3b8] font-pixel-display text-xs py-3 cursor-pointer"
          >
            Title Screen
          </button>
        </div>

        <p className="text-[11px] text-[#94a3b8] text-center">
          WASD Move · Mouse Shoot · Space Dash · Q Swap · E Interact
        </p>
      </div>
    </div>
  );
};

interface RunSummaryModalProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onReturnHub: () => void;
}

export const RunSummaryModal: React.FC<RunSummaryModalProps> = ({
  summary,
  onPlayAgain,
  onReturnHub,
}) => {
  const mins = Math.floor(summary.timeSeconds / 60);
  const secs = summary.timeSeconds % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;
  const totalGems = summary.gemsEarned + summary.bonusGems;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div className="pixel-frame w-full max-w-md p-6 flex flex-col gap-5">
        <div className="text-center border-b-2 border-[#14110f] pb-4">
          <h2
            className={`font-pixel-display text-xl tracking-wider ${
              summary.victory ? 'text-[#fde047]' : 'text-[#ef4444]'
            }`}
          >
            {summary.victory ? 'CRYPT CONQUERED' : 'FALLEN IN BATTLE'}
          </h2>
          <p className="text-xs text-[#cbd5e1] mt-2">
            {summary.victory
              ? 'The Crimson Overlord has fallen. The Iron Crypt is yours.'
              : `Defeated on Floor ${summary.floorLabel}. Spend Soul Gems in the Sanctuary to grow stronger.`}
          </p>
        </div>

        {/* Quantitative Run Stats */}
        <div className="bg-[#181920] border-2 border-[#101116] p-4 flex flex-col gap-2.5 text-xs tabular-nums">
          <div className="flex justify-between">
            <span className="text-[#94a3b8]">Floor Reached</span>
            <span className="font-pixel-display text-[#f8fafc]">{summary.floorLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94a3b8]">Enemies Defeated</span>
            <span className="font-pixel-display text-[#f8fafc]">{summary.kills}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94a3b8]">Bosses Slain</span>
            <span className="font-pixel-display text-[#fb923c]">{summary.bossesSlain}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94a3b8]">Run Duration</span>
            <span className="font-pixel-display text-[#f8fafc]">{timeStr}</span>
          </div>
          <div className="border-t border-[#2c2f3d] my-1" />
          <div className="flex justify-between">
            <span className="text-[#7dd3fc]">Soul Gems Collected</span>
            <span className="font-pixel-display text-[#38bdf8]">+{summary.gemsEarned}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#7dd3fc]">Completion Bonus</span>
            <span className="font-pixel-display text-[#38bdf8]">+{summary.bonusGems}</span>
          </div>
          <div className="flex justify-between pt-1">
            <span className="text-[#f8fafc] font-bold">Total Soul Gems Kept</span>
            <span className="font-pixel-display text-sm text-[#fde047]">+{totalGems}</span>
          </div>
        </div>

        {summary.newlyUnlockedWeapons.length > 0 && (
          <div className="bg-[#1e2620] border-2 border-[#14532d] px-3.5 py-2.5 text-center">
            <div className="font-pixel-display text-[10px] text-[#4ade80]">ARMORY UNLOCKED</div>
            <div className="text-xs text-[#f8fafc] mt-1">
              {summary.newlyUnlockedWeapons.join(' · ')}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={onPlayAgain}
            className="pixel-btn flex-1 bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-xs py-3 whitespace-nowrap cursor-pointer"
          >
            Play Again
          </button>
          <button
            onClick={onReturnHub}
            className="pixel-btn flex-1 bg-[#0284c7] hover:bg-[#0ea5e9] text-white font-pixel-display text-xs py-3 whitespace-nowrap cursor-pointer"
          >
            Sanctuary Upgrades
          </button>
        </div>
      </div>
    </div>
  );
};
