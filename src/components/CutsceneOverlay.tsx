/**
 * IRONCRYPT — CutsceneOverlay (E2-b): three-mode theater presentation for the
 * CutsceneDirector. Pure props-driven: it never touches the director or meta;
 * App subscribes to `CutsceneDirector` and feeds `CutsceneState` in, while the
 * per-frame `tick(dtMs)` (cg holdMs / fade ms auto-advance) is emitted back
 * through `onTick`.
 *
 * Modes (`script.presentation`):
 *  - `cinematic`:        top/bottom letterbox + full-bleed pixel CG with a
 *                        light 1.0→1.08 Ken Burns + ambientFx particle layer
 *                        (snow/embers/ash/mist/rift) + minimal film subtitle
 *                        with a small bust portrait;
 *  - `boss_entrance`:    boss arrival card + name banner (bronze/amber) with
 *                        `shake` / `flash` line effects;
 *  - `letterbox_banner`: in-act light bottom subtitle band only — no
 *                        full-screen dim, never blocks play view, no pop-ups.
 *
 * V1-Live-Stage (卷一实机演剧): acts 1–10 with `cinematic` / `boss_entrance`
 * drop the opaque backdrop and the full-screen static CG `<img>` entirely —
 * the stage is the LIVE 60fps game scene behind (engine keeps torches,
 * weather, rigs breathing while paused by 'cutscene' only). Presentation is
 * reduced to: slim 8vh cinematic bars (slide in/out) + soft corner vignette
 * (clear center) + the same minimal subtitle bar; boss_entrance renders its
 * nameplate as a slim strip under the TOP bar so the boss sprite on center
 * stage is never covered. Acts 11–30 keep the classic CG theater zero-regress.
 *
 * Sticky CG / zero-broken-image: from `beatIndex` we scan backwards to the
 * nearest `kind:'cg'` beat and keep its cg/kenBurns/ambientFx; a missing file
 * (`<img onError>`) or a cg-less script falls back per act volume to
 * `cg_act1_gate.png` (acts 1–10) / `cg_act2_depths.png` (11–20) /
 * `cg_act3_citadel.png` (21–30).
 *
 * Input: capture-phase keyboard (Space/Enter advance·choose, ↑/↓ move choice,
 * Esc skip (history first), H history) + mouse + gamepad polling (A advance /
 * B close history, dpad/stick ↑↓). Visual language: iron-tomb bronze
 * #5a3e28/#c99762 + deep iron #0f1420/#171d29 + amber gold #f59e0b/#fde047.
 * No neon purple anywhere.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CutsceneState } from '../game/cutscene/director';
import { isVol1LiveStage } from '../game/cutscene/stageChoreography';
import type { AmbientFx, KenBurnsDir } from '../game/cutscene/types';
import { ACT_BUNDLES_BY_ACT } from '../game/story/acts';
import type { LanguageCode, LocalizedText } from '../game/story/types';

interface CutsceneOverlayProps {
  state: CutsceneState;
  lang: LanguageCode;
  /** Per-frame director tick (drives cg holdMs / fade ms auto-advance). */
  onTick(dtMs: number): void;
  onAdvance(): void;
  onSkip(): void;
  onChoose(choiceIdOrIndex: string | number): void;
  onMoveChoice(delta: number): void;
  /** V1-A: shared engine FX channel (shake / white flash / hitstop). */
  onFx?(fx: { shake?: number; flash?: boolean; hitstopMs?: number }): void;
  /**
   * V1-Live-Stage: 演出刚结束（activeScript → null）后的黑边滑出窗口 ——
   * 仅渲染上下窄电影黑边平滑收起，随后 App 卸载本组件（其他一切不渲染）。
   */
  exiting?: boolean;
}

const BRONZE = '#5a3e28';
const BRONZE_LIGHT = '#c99762';
const IRON_DEEP = '#0f1420';
const IRON_PANEL = '#171d29';
const GOLD = '#f59e0b';
const GOLD_LIGHT = '#fde047';

const STORY_ASSET_BASE = 'assets/story';

/** Per-act-volume fallback CG (zero broken images): 卷一/卷二/卷三. */
function fallbackCgForAct(act: number): string {
  if (act >= 21) return 'cg_act3_citadel';
  if (act >= 11) return 'cg_act2_depths';
  return 'cg_act1_gate';
}

function pickText(text: LocalizedText | undefined, lang: LanguageCode): string {
  if (!text) return '';
  return text[lang] ?? text.en;
}

interface StickyCg {
  cg: string;
  kenBurns?: KenBurnsDir;
  ambientFx?: AmbientFx;
  /** cg beat index (Ken Burns replays per beat). */
  beatIndex: number;
  /** cg beat holdMs (Ken Burns duration syncs to it; fallback 2600). */
  holdMs: number;
}

/** Scan backwards from beatIndex to the most recent cg beat (sticky CG). */
function stickyCg(state: CutsceneState): StickyCg | null {
  const script = state.activeScript;
  if (!script) return null;
  for (let i = Math.min(state.beatIndex, script.beats.length - 1); i >= 0; i--) {
    const b = script.beats[i];
    if (b && b.kind === 'cg') return { cg: b.cg, kenBurns: b.kenBurns, ambientFx: b.ambientFx, beatIndex: i, holdMs: b.holdMs ?? 2600 };
  }
  return null;
}

/* ------------------------------- styles ---------------------------------- */
/* Component-scoped keyframes keep all cutscene motion in one place. */

const CUTSCENE_CSS = `
@keyframes cutLetterboxIn { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes cutLetterboxOutTop { from { transform: translateY(0); } to { transform: translateY(-100%); } }
@keyframes cutLetterboxOutBottom { from { transform: translateY(0); } to { transform: translateY(100%); } }
@keyframes cutKenBurnsIn    { from { transform: scale(1.00); } to { transform: scale(1.08); } }
@keyframes cutKenBurnsOut   { from { transform: scale(1.08); } to { transform: scale(1.00); } }
@keyframes cutKenBurnsLeft  { from { transform: scale(1.06) translateX(1.6%); } to { transform: scale(1.06) translateX(-1.6%); } }
@keyframes cutKenBurnsRight { from { transform: scale(1.06) translateX(-1.6%); } to { transform: scale(1.06) translateX(1.6%); } }
@keyframes cutKenBurnsUp    { from { transform: scale(1.06) translateY(1.6%); } to { transform: scale(1.06) translateY(-1.6%); } }
@keyframes cutKenBurnsDown  { from { transform: scale(1.06) translateY(-1.6%); } to { transform: scale(1.06) translateY(1.6%); } }
@keyframes cutSubtitleIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes cutBannerIn { from { opacity: 0; transform: scaleX(0.55); letter-spacing: 14px; } to { opacity: 1; transform: scaleX(1); letter-spacing: 6px; } }
@keyframes cutCardIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
@keyframes cutShake {
  0%, 100% { transform: translate(0, 0); }
  20% { transform: translate(-7px, 3px); }
  40% { transform: translate(6px, -4px); }
  60% { transform: translate(-5px, -3px); }
  80% { transform: translate(4px, 4px); }
}
@keyframes cutFlash { 0% { opacity: 0.85; } 100% { opacity: 0; } }
.cut-kenburns-in    { animation: cutKenBurnsIn 9s linear forwards; }
.cut-kenburns-out   { animation: cutKenBurnsOut 9s linear forwards; }
.cut-kenburns-left  { animation: cutKenBurnsLeft 9s linear forwards; }
.cut-kenburns-right { animation: cutKenBurnsRight 9s linear forwards; }
.cut-kenburns-up    { animation: cutKenBurnsUp 9s linear forwards; }
.cut-kenburns-down  { animation: cutKenBurnsDown 9s linear forwards; }
.cut-shaking { animation: cutShake 0.45s linear 1; }
`;

const KEN_BURNS_CLASS: Record<KenBurnsDir, string> = {
  in: 'cut-kenburns-in',
  out: 'cut-kenburns-out',
  left: 'cut-kenburns-left',
  right: 'cut-kenburns-right',
  up: 'cut-kenburns-up',
  down: 'cut-kenburns-down',
};

/* --------------------------- ambient particles ---------------------------- */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

function spawnParticle(type: AmbientFx, w: number, h: number): Particle {
  const r = Math.random;
  switch (type) {
    case 'snow':
      return { x: r() * w, y: r() * h, vx: (r() - 0.5) * 12, vy: 22 + r() * 26, size: 1.5 + r() * 2.5, alpha: 0.35 + r() * 0.45, phase: r() * Math.PI * 2 };
    case 'embers':
      return { x: r() * w, y: h + r() * h * 0.3, vx: (r() - 0.5) * 10, vy: -(26 + r() * 44), size: 1.2 + r() * 2.2, alpha: 0.5 + r() * 0.5, phase: r() * Math.PI * 2 };
    case 'ash':
      return { x: r() * w, y: r() * h, vx: -(8 + r() * 14), vy: 10 + r() * 16, size: 1.4 + r() * 2.4, alpha: 0.22 + r() * 0.4, phase: r() * Math.PI * 2 };
    case 'mist':
      return { x: r() * w, y: h * (0.55 + r() * 0.45), vx: (r() < 0.5 ? -1 : 1) * (6 + r() * 10), vy: (r() - 0.5) * 3, size: 120 + r() * 200, alpha: 0.05 + r() * 0.07, phase: r() * Math.PI * 2 };
    case 'rift':
      return { x: r() * w, y: r() * h, vx: (r() - 0.5) * 4, vy: -(4 + r() * 10), size: 1 + r() * 2, alpha: 0.4 + r() * 0.5, phase: r() * Math.PI * 2 };
  }
}

/** Canvas layer drawing the 5 ambientFx families; restarts on fx change. */
function AmbientParticleLayer({ fx }: { fx?: AmbientFx }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!fx || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const COUNT = fx === 'mist' ? 8 : 46;
    particlesRef.current = Array.from({ length: COUNT }, () => spawnParticle(fx, canvas.width, canvas.height));

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const p of particlesRef.current) {
        p.phase += dt * 1.7;
        p.x += p.vx * dt * dpr;
        p.y += p.vy * dt * dpr;
        // wrap-around keeps the field continuous
        if (p.y > h + 40 * dpr) { p.y = -20 * dpr; p.x = Math.random() * w; }
        if (p.y < -40 * dpr) { p.y = h + 20 * dpr; p.x = Math.random() * w; }
        if (p.x > w + 60 * dpr) p.x = -30 * dpr;
        if (p.x < -60 * dpr) p.x = w + 30 * dpr;
      }

      for (const p of particlesRef.current) {
        switch (fx) {
          case 'snow': {
            const sway = Math.sin(p.phase) * 14 * dpr;
            ctx.fillStyle = `rgba(226, 232, 240, ${p.alpha})`;
            ctx.fillRect(p.x + sway, p.y, p.size * dpr, p.size * dpr);
            break;
          }
          case 'embers': {
            const flicker = 0.55 + 0.45 * Math.sin(p.phase * 2.3);
            ctx.fillStyle = `rgba(245, 158, 11, ${p.alpha * flicker})`;
            ctx.fillRect(p.x, p.y, p.size * dpr, p.size * dpr);
            ctx.fillStyle = `rgba(253, 224, 71, ${p.alpha * flicker * 0.5})`;
            ctx.fillRect(p.x, p.y, Math.max(1, p.size * 0.5 * dpr), Math.max(1, p.size * 0.5 * dpr));
            break;
          }
          case 'ash': {
            ctx.fillStyle = `rgba(148, 163, 184, ${p.alpha})`;
            ctx.fillRect(p.x + Math.sin(p.phase) * 6 * dpr, p.y, p.size * dpr, p.size * dpr);
            break;
          }
          case 'mist': {
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * dpr);
            grad.addColorStop(0, `rgba(201, 151, 98, ${p.alpha * (0.7 + 0.3 * Math.sin(p.phase))})`);
            grad.addColorStop(1, 'rgba(201, 151, 98, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(p.x - p.size * dpr, p.y - p.size * dpr, p.size * 2 * dpr, p.size * 2 * dpr);
            break;
          }
          case 'rift': {
            const twinkle = 0.5 + 0.5 * Math.sin(p.phase * 3.1);
            const grad = ctx.createLinearGradient(p.x, p.y - 14 * dpr, p.x, p.y + 14 * dpr);
            grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
            grad.addColorStop(0.5, `rgba(244, 63, 94, ${p.alpha * twinkle * 0.8})`);
            grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(p.x, p.y - 14 * dpr, p.size * 0.8 * dpr, 28 * dpr);
            break;
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [fx]);

  if (!fx) return null;
  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" style={{ mixBlendMode: 'screen' }} />;
}

/* ------------------------------ the overlay -------------------------------- */

export function CutsceneOverlay({
  state,
  lang,
  onTick,
  onAdvance,
  onSkip,
  onChoose,
  onMoveChoice,
  onFx,
  exiting,
}: CutsceneOverlayProps) {
  const script = state.activeScript;
  const [cgFailed, setCgFailed] = useState<Record<string, boolean>>({});
  const [portraitFailed, setPortraitFailed] = useState<Record<string, boolean>>({});
  const [showHistory, setShowHistory] = useState(false);
  const [shakeOn, setShakeOn] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  /** V1-A JRPG typewriter: chars revealed so far on the current line (26ms/字). */
  const [typedChars, setTypedChars] = useState(0);
  const skipBusyRef = useRef(false);

  const line = useMemo(() => {
    if (!script) return null;
    const b = script.beats[state.beatIndex];
    return b && b.kind === 'line' ? b : null;
  }, [script, state.beatIndex]);

  /* per-frame tick (App passes it through to CutsceneDirector.tick) */
  useEffect(() => {
    if (!script) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      onTick(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [script, onTick]);

  /* line effects: shake / flash (per beat change) — also drive the shared
   * engine FX channel (cutsceneFx) so演出与战斗共用同一套震屏/闪白/顿帧. */
  useEffect(() => {
    if (!line?.effect) return;
    if (line.effect === 'shake') {
      setShakeOn(true);
      onFx?.({ shake: 9.5, hitstopMs: 45 });
      const t = window.setTimeout(() => setShakeOn(false), 500);
      return () => window.clearTimeout(t);
    }
    if (line.effect === 'flash') {
      setFlashKey((k) => k + 1);
      onFx?.({ flash: true, hitstopMs: 65 });
    }
  }, [line, onFx]);

  /* V1-A JRPG typewriter: 26ms/字; restart on every line beat. */
  const fullLineText = line ? pickText(line.text, lang) : '';
  useEffect(() => {
    setTypedChars(0);
    if (!line) return;
    const full = pickText(line.text, lang);
    if (!full) return;
    const iv = window.setInterval(() => {
      setTypedChars((n) => {
        if (n >= full.length) {
          window.clearInterval(iv);
          return n;
        }
        return n + 1;
      });
    }, 26);
    return () => window.clearInterval(iv);
  }, [line, lang]);

  const isChoice = state.phase === 'choice';
  const presentation = script?.presentation ?? 'cinematic';
  const isCinematic = presentation === 'cinematic';
  const isBossEntrance = presentation === 'boss_entrance';
  const isBanner = presentation === 'letterbox_banner';
  /**
   * V1-Live-Stage: 卷一 cinematic / boss_entrance → 实机演剧舞台。舞台背景
   * 完全透明（底层 60fps 真实地牢/圣殿 + 精绘骨骼角色清晰可见），只有上下
   * 窄电影黑边 + 柔和四角暗角 + 底部字幕条；绝无全屏静态 CG 幻灯片。
   * 卷二/卷三（act > 10）与 banner 保持原有呈现零回退。
   */
  const liveStage = script ? isVol1LiveStage(script.act, presentation) : false;
  const skippable = script?.skippable !== false;

  const triggerSkip = useCallback(() => {
    if (!skippable || isChoice || skipBusyRef.current) return;
    skipBusyRef.current = true;
    onSkip();
    window.setTimeout(() => { skipBusyRef.current = false; }, 300);
  }, [skippable, isChoice, onSkip]);

  const advanceOrChoose = useCallback(() => {
    if (isChoice) {
      onChoose(state.selectedChoice);
      return;
    }
    // JRPG typewriter: first press completes the line, second advances.
    if (line && typedChars < fullLineText.length) {
      setTypedChars(fullLineText.length);
      return;
    }
    onAdvance();
  }, [isChoice, onChoose, onAdvance, state.selectedChoice, line, typedChars, fullLineText]);

  /* capture-phase keyboard: the cutscene owns the screen */
  useEffect(() => {
    if (!script) return;
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (showHistory) {
        if (e.key === 'Escape' || e.key === 'h' || e.key === 'H') setShowHistory(false);
        e.preventDefault();
        return;
      }
      switch (e.key) {
        case 'Enter':
        case ' ':
          e.preventDefault();
          advanceOrChoose();
          break;
        case 'ArrowUp':
          if (isChoice) { e.preventDefault(); onMoveChoice(-1); }
          break;
        case 'ArrowDown':
          if (isChoice) { e.preventDefault(); onMoveChoice(1); }
          break;
        case 'h':
        case 'H':
          setShowHistory(true);
          break;
        case 'Escape':
          e.preventDefault();
          triggerSkip();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [script, showHistory, isChoice, advanceOrChoose, onMoveChoice, triggerSkip]);

  /* gamepad polling: A advance/choose, B close history, stick/dpad ↑↓ */
  useEffect(() => {
    if (!script) return;
    let raf = 0;
    let prevA = false;
    let prevB = false;
    let prevUp = false;
    let prevDown = false;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const a = pad.buttons[0]?.pressed;
        const b = pad.buttons[1]?.pressed;
        const up = pad.buttons[12]?.pressed || pad.axes[1] < -0.6;
        const down = pad.buttons[13]?.pressed || pad.axes[1] > 0.6;
        if (a && !prevA) {
          if (showHistory) setShowHistory(false);
          else advanceOrChoose();
        }
        if (b && !prevB && showHistory) setShowHistory(false);
        if (up && !prevUp && isChoice) onMoveChoice(-1);
        if (down && !prevDown && isChoice) onMoveChoice(1);
        prevA = !!a; prevB = !!b; prevUp = !!up; prevDown = !!down;
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [script, showHistory, isChoice, advanceOrChoose, onMoveChoice]);

  if (!script) {
    // V1-Live-Stage: 黑边滑出窗口（仅卷一实机演剧结束后，App 保持 520ms）。
    if (exiting) {
      return (
        <div className="fixed inset-0 z-50 pointer-events-none">
          <style>{CUTSCENE_CSS}</style>
          <div
            className="absolute top-0 left-0 right-0 z-20 bg-black"
            style={{ height: '8vh', animation: 'cutLetterboxOutTop 0.45s ease-in both' }}
          />
          <div
            className="absolute bottom-0 left-0 right-0 z-20 bg-black"
            style={{ height: '8vh', animation: 'cutLetterboxOutBottom 0.45s ease-in both' }}
          />
        </div>
      );
    }
    return null;
  }

  /* sticky CG + zero-broken-image fallback */
  const sticky = stickyCg(state);
  const fallback = fallbackCgForAct(script.act);
  const cgKey = !cgFailed[sticky?.cg ?? ''] && sticky ? sticky.cg : fallback;
  const cgSrc = `${STORY_ASSET_BASE}/${cgKey}.png`;
  const kenBurnsClass = sticky?.kenBurns ? KEN_BURNS_CLASS[sticky.kenBurns] : 'cut-kenburns-in';

  const bundle = ACT_BUNDLES_BY_ACT[script.act];
  // V1-A P1: boss_entrance card prefers the first NON-ash speaker name in the
  // script beats (e.g. the hidden boss introduces itself), falling back to the
  // bundle's boss name.
  const entranceBeat = isBossEntrance
    ? script.beats.find(
        (b): b is Extract<typeof b, { kind: 'line' }> =>
          b.kind === 'line' && b.speakerId !== 'ash' && Boolean(b.speakerName),
      )
    : null;
  const bossName = entranceBeat?.speakerName
    ? pickText(entranceBeat.speakerName, lang)
    : pickText(bundle?.boss?.name, lang);
  const actTitle = pickText(bundle?.title, lang);

  const speakerName = line?.speakerName ? pickText(line.speakerName, lang) : '';
  const lineText = line ? pickText(line.text, lang).slice(0, typedChars) : '';
  const bustSrc = line?.portrait ? `${STORY_ASSET_BASE}/${line.portrait}.png` : null;
  const bustFailed = line?.portrait ? Boolean(portraitFailed[line.portrait]) : false;
  const bustSide = line?.side === 'right' ? 'right' : 'left';
  const isNarrator = !line || line.side === 'narrator' || !line.side;

  const choiceList = isChoice ? state.visibleChoices : [];

  const subtitleBlock = (large: boolean) => (
    <div
      key={`sub-${state.beatIndex}`}
      className={`relative z-10 mx-auto w-[min(92vw,860px)] ${large ? 'mb-[2.5vh]' : ''}`}
      style={{ animation: 'cutSubtitleIn 0.35s ease-out both', pointerEvents: isBanner ? 'auto' : undefined }}
    >
      <div
        className="flex items-end gap-3 px-4 py-3"
        style={{
          background: 'linear-gradient(to top, rgba(9, 10, 15, 0.92), rgba(9, 10, 15, 0.55) 70%, rgba(9, 10, 15, 0))',
          borderBottom: `2px solid ${BRONZE}`,
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={advanceOrChoose}
      >
        {/* small bust portrait (left/right speakers only) */}
        {!isNarrator && line?.portrait && (
          <div
            className="shrink-0 flex items-center justify-center overflow-hidden border-2"
            style={{ width: 52, height: 52, background: IRON_PANEL, borderColor: BRONZE }}
          >
            {bustSrc && !bustFailed ? (
              <img
                src={bustSrc}
                alt={speakerName}
                className="w-full h-full object-cover pixelated"
                onError={() => setPortraitFailed((m) => ({ ...m, [line.portrait as string]: true }))}
              />
            ) : (
              <span className="font-pixel-display text-lg" style={{ color: BRONZE_LIGHT }}>
                {(speakerName || '?').charAt(0)}
              </span>
            )}
          </div>
        )}
        <div className="min-w-0 flex-1">
          {speakerName && (
            <div className="font-pixel-display text-[10px] tracking-widest mb-1" style={{ color: GOLD_LIGHT }}>
              {speakerName}
            </div>
          )}
          <p
            className={`font-pixel-display leading-relaxed whitespace-pre-wrap ${isNarrator ? 'italic' : ''}`}
            style={{ color: isNarrator ? '#cbd5e1' : '#f1f5f9', fontSize: large ? 15 : 14, minHeight: '1.6em' }}
          >
            {lineText}
          </p>
        </div>
        {!isChoice && (
          <span className="shrink-0 self-end font-pixel-display text-[10px] animate-pulse" style={{ color: GOLD }}>
            ▾
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-50 ${shakeOn ? 'cut-shaking' : ''}`}
      style={isBanner ? { pointerEvents: 'none' } : undefined}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onMouseUp={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <style>{CUTSCENE_CSS}</style>

      {/* V1-Live-Stage: 实机演剧完全无背景板（真实场景即舞台）；卷二/卷三
          boss_entrance 保留半透明压暗，cinematic 全黑幕；banner 从不压暗 */}
      {(isCinematic || isBossEntrance) && !liveStage && (
        <div className="absolute inset-0" style={{ background: isBossEntrance ? 'rgba(9, 10, 15, 0.78)' : IRON_DEEP }} />
      )}

      {/* full-bleed CG stage + Ken Burns + ambient particles (not in banner mode);
          V1-A: Ken Burns duration syncs to the cg beat's holdMs and replays per beat;
          V1-Live-Stage: 卷一实机演剧绝不渲染全屏静态 CG <img> —— 底层是活的游戏画面 */}
      {!isBanner && !liveStage && (
        <div className={`absolute inset-0 overflow-hidden ${isCinematic ? 'top-[11vh] bottom-[11vh]' : ''}`}>
          <div
            key={`cg-${sticky?.beatIndex ?? 0}-${cgKey}`}
            className={`w-full h-full ${kenBurnsClass}`}
            style={{ animationDuration: `${sticky?.holdMs ?? 2600}ms` }}
          >
            <img
              src={cgSrc}
              alt=""
              className="w-full h-full object-cover pixelated"
              onError={() => setCgFailed((m) => ({ ...m, [sticky?.cg ?? cgKey]: true }))}
            />
          </div>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(9,10,15,0.35), rgba(9,10,15,0) 30%, rgba(9,10,15,0) 55%, rgba(9,10,15,0.55))' }} />
          <AmbientParticleLayer fx={sticky?.ambientFx} />
        </div>
      )}

      {/* V1-Live-Stage: 柔和四角径向暗角 —— 中心完全透明清晰，绝不发糊挡角色 */}
      {liveStage && (
        <div
          className="absolute inset-0 z-10 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 74% 60% at 50% 46%, rgba(0,0,0,0) 52%, rgba(2,4,10,0.42) 100%)' }}
        />
      )}

      {/* flash effect overlay (boss_entrance / cinematic line effect) */}
      {flashKey > 0 && (
        <div
          key={`flash-${flashKey}`}
          className="absolute inset-0 z-30 pointer-events-none bg-white"
          style={{ animation: 'cutFlash 0.5s ease-out 1 both' }}
        />
      )}

      {/* cinematic letterbox bars (classic CG mode, acts 11-30) */}
      {isCinematic && !liveStage && (
        <>
          <div
            className="absolute top-0 left-0 right-0 z-20 bg-black origin-top"
            style={{ height: '11vh', animation: 'cutLetterboxIn 0.5s ease-out both' }}
          />
          <div
            className="absolute bottom-0 left-0 right-0 z-20 bg-black origin-bottom"
            style={{ height: '11vh', animation: 'cutLetterboxIn 0.5s ease-out both' }}
          />
        </>
      )}

      {/* V1-Live-Stage: 上下窄电影黑边（8vh，平滑滑入）—— 真实舞台间的电影感画幅 */}
      {liveStage && (
        <>
          <div
            className="absolute top-0 left-0 right-0 z-20 bg-black origin-top"
            style={{ height: '8vh', animation: 'cutLetterboxIn 0.55s ease-out both' }}
          />
          <div
            className="absolute bottom-0 left-0 right-0 z-20 bg-black origin-bottom"
            style={{ height: '8vh', animation: 'cutLetterboxIn 0.55s ease-out both' }}
          />
        </>
      )}

      {/* boss_entrance: arrival card + name banner (classic CG mode, acts 11-30) */}
      {isBossEntrance && !liveStage && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none">
          <div
            key={`card-${state.beatIndex}`}
            className="flex flex-col items-center gap-3 px-10 py-6 max-w-[min(90vw,720px)]"
            style={{
              background: 'linear-gradient(180deg, rgba(23, 29, 41, 0.92), rgba(15, 20, 32, 0.94))',
              border: `3px solid ${BRONZE}`,
              boxShadow: `0 0 0 3px ${IRON_DEEP}, 0 0 42px rgba(90, 62, 40, 0.55)`,
              animation: 'cutCardIn 0.45s ease-out both',
            }}
          >
            <span className="font-pixel-display text-[10px] tracking-[0.4em]" style={{ color: BRONZE_LIGHT }}>
              {actTitle}
            </span>
            <div className="h-[3px] w-full" style={{ background: `linear-gradient(90deg, transparent, ${BRONZE}, transparent)` }} />
            <h2
              className="font-pixel-display text-xl sm:text-3xl text-center whitespace-nowrap"
              style={{ color: GOLD_LIGHT, textShadow: `0 0 18px rgba(245, 158, 11, 0.45), 0 3px 0 #0a0b0e` }}
            >
              {bossName || '??'}
            </h2>
            <div className="h-[3px] w-full" style={{ background: `linear-gradient(90deg, transparent, ${BRONZE}, transparent)` }} />
            <span
              className="font-pixel-display text-[9px] px-3 py-1 tracking-[0.35em]"
              style={{ color: '#0f1420', background: GOLD }}
            >
              BOSS
            </span>
          </div>
        </div>
      )}

      {/* V1-Live-Stage: boss_entrance 压迫感登场名牌条 —— 贴顶部黑边下方，
          绝不遮挡画面中央正在亮相的精绘 Boss 本体 */}
      {isBossEntrance && liveStage && (
        <div
          className="absolute left-0 right-0 z-20 flex justify-center pointer-events-none"
          style={{ top: 'calc(8vh + 10px)' }}
        >
          <div
            key={`plate-${state.beatIndex}`}
            className="flex items-center gap-4 px-8 py-2.5 max-w-[min(88vw,680px)]"
            style={{
              background: 'linear-gradient(180deg, rgba(23, 29, 41, 0.92), rgba(15, 20, 32, 0.88))',
              border: `3px solid ${BRONZE}`,
              borderTop: 'none',
              boxShadow: `0 0 0 3px ${IRON_DEEP}, 0 6px 26px rgba(90, 62, 40, 0.45)`,
              animation: 'cutCardIn 0.45s ease-out both',
            }}
          >
            <span className="font-pixel-display text-[9px] tracking-[0.3em] whitespace-nowrap" style={{ color: BRONZE_LIGHT }}>
              {actTitle}
            </span>
            <div className="h-6 w-[3px] shrink-0" style={{ background: `linear-gradient(180deg, transparent, ${BRONZE}, transparent)` }} />
            <h2
              className="font-pixel-display text-base sm:text-xl text-center whitespace-nowrap"
              style={{ color: GOLD_LIGHT, textShadow: `0 0 16px rgba(245, 158, 11, 0.45), 0 3px 0 #0a0b0e` }}
            >
              {bossName || '??'}
            </h2>
            <span
              className="font-pixel-display text-[8px] px-2.5 py-1 tracking-[0.3em] shrink-0"
              style={{ color: '#0f1420', background: GOLD }}
            >
              BOSS
            </span>
          </div>
        </div>
      )}

      {/* subtitle / choices zone (bottom) */}
      <div
        className={`absolute left-0 right-0 z-30 flex flex-col ${
          liveStage ? 'bottom-[8vh]' : isCinematic ? 'bottom-[11vh]' : 'bottom-0'
        }`}
        style={isBossEntrance && !liveStage ? { bottom: '4vh' } : undefined}
      >
        {/* choice prompt (theater-style panel, still per presentation zone) */}
        {isChoice && script.choice && (
          <div className="mx-auto w-[min(92vw,720px)] mb-4 pixel-frame-dark px-4 py-4" style={isBanner ? { pointerEvents: 'auto' } : undefined}>
            <p className="font-pixel-display text-sm mb-3 text-center" style={{ color: GOLD_LIGHT }}>
              {pickText(script.choice.prompt, lang)}
            </p>
            <div className="flex flex-col gap-2">
              {choiceList.map((c, i) => (
                <button
                  key={c.id}
                  className={`text-left px-4 py-2.5 font-pixel-display text-sm border-2 transition-colors cursor-pointer ${
                    i === state.selectedChoice ? 'bg-[#3a2c14]' : 'bg-[#241b12] hover:bg-[#2d2216]'
                  }`}
                  style={{ borderColor: i === state.selectedChoice ? GOLD : BRONZE, color: i === state.selectedChoice ? GOLD_LIGHT : '#e2c9a0' }}
                  onClick={(e) => { e.stopPropagation(); onChoose(c.id); }}
                  onMouseEnter={() => { if (i !== state.selectedChoice) onMoveChoice(i - state.selectedChoice); }}
                >
                  {i === state.selectedChoice ? '▸ ' : '　'}
                  {pickText(c.text, lang)}
                </button>
              ))}
            </div>
          </div>
        )}

        {isChoice ? null : subtitleBlock(isCinematic || isBossEntrance)}
      </div>

      {/* top-right controls: skip / history (clickable even in banner mode) */}
      {!showHistory && (
        <div className="absolute top-3 right-3 z-40 flex items-center gap-2" style={{ pointerEvents: 'auto' }}>
          {skippable && !isChoice && (
            <button
              className="pixel-frame-dark px-3 py-1.5 text-[10px] font-pixel-display text-[#e2c9a0] active:translate-y-[1px] cursor-pointer"
              onClick={(e) => { e.stopPropagation(); triggerSkip(); }}
              title="Esc"
            >
              SKIP »
            </button>
          )}
          <button
            className="pixel-frame-dark px-3 py-1.5 text-[10px] font-pixel-display text-[#e2c9a0] cursor-pointer"
            onClick={(e) => { e.stopPropagation(); setShowHistory(true); }}
          >
            LOG (H)
          </button>
        </div>
      )}

      {/* history panel */}
      {showHistory && (
        <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-6" style={{ pointerEvents: 'auto' }}>
          <div className="pixel-frame-dark w-[min(92vw,720px)] max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b-2 border-[#090a0f]">
              <h3 className="font-pixel-display text-sm" style={{ color: BRONZE_LIGHT }}>LOG</h3>
              <button
                className="pixel-frame px-3 py-1 text-[10px] font-pixel-display cursor-pointer"
                style={{ color: GOLD_LIGHT }}
                onClick={() => setShowHistory(false)}
              >
                ✕ (Esc)
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-3 flex flex-col gap-3">
              {state.history.length === 0 && (
                <p className="text-xs text-[#94a3b8] font-pixel-display">…</p>
              )}
              {state.history.map((h, i) => (
                <div key={i} className="text-sm">
                  {h.kind === 'cg' && h.asset && (
                    <span className="font-pixel-display text-[10px] mr-2" style={{ color: GOLD }}>[CG {h.asset}]</span>
                  )}
                  {h.kind === 'fade' && h.asset && (
                    <span className="font-pixel-display text-[10px] mr-2" style={{ color: BRONZE_LIGHT }}>[FADE {h.asset}]</span>
                  )}
                  {h.speakerName && (
                    <span className="font-pixel-display text-[10px] mr-2" style={{ color: GOLD_LIGHT }}>
                      {pickText(h.speakerName, lang)}
                    </span>
                  )}
                  {h.text && <span className="text-[#e2e8f0]">{pickText(h.text, lang)}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
