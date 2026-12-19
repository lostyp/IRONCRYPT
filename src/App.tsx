import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementManager, LocalAchievementProvider } from './game/achievements/achievementManager';
import { AchievementToast } from './components/AchievementToast';
import { BestiaryToast } from './components/BestiaryToast';
import { CampaignSelectModal } from './components/CampaignSelectModal';
import { CodexModal } from './components/CodexModal';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { ForgeModal } from './components/ForgeModal';
import { GameHud } from './components/GameHud';
import { HubModals } from './components/HubModals';
import { InventoryModal } from './components/InventoryModal';
import { FloorMapModal, PauseModal, RunSummaryModal } from './components/Overlays';
import { PerkChoiceModal } from './components/PerkChoiceModal';
import { ShrineModal } from './components/ShrineModal';
import { StoryOverlay } from './components/StoryOverlay';
import { TitleScreen } from './components/TitleScreen';
import { audio, clampVolumePct } from './game/audio';
import { RELICS } from './game/build/relics';
import { loadMetaProgress, saveMetaProgress } from './game/data';
import { GameEngine } from './game/engine';
import { gameBus } from './game/events/gameBus';
import { CutsceneDirector, type CutsceneState } from './game/cutscene/director';
import { isVol1LiveStage } from './game/cutscene/stageChoreography';
import type { ActTrigger } from './game/cutscene/types';
import { EventOverlay } from './components/EventOverlay';
import { EVENTS_BY_ACT, type StoryEventChoice, type StoryEventDef } from './game/story/events';
import { subscribeLanguage, useI18n } from './game/i18n';
import { StoryManager, type StoryRuntimeState } from './game/story/storyManager';
import { resolveEndingForMeta } from './game/story/storyData';
import { onAssetsLoaded, preloadGameAssets } from './game/sprites';
import type { PerkOffer } from './game/build/buildManager';
import { GameScreen, HeroId, HubModalType, HudSnapshot, MetaProgress, RoomType, RunSummary } from './game/types';
import type { ShrineDef } from './game/world/shrines';
import { vol1ActBriefing, vol1NextObjective } from './game/campaign/vol1QuestBoard';
import { useMemo } from 'react';

export default function App() {
  const { lang } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [hubModal, setHubModal] = useState<HubModalType>(null);
  const [mapOpen, setMapOpen] = useState<boolean>(false);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => audio.isSfxMuted());
  const [musicMuted, setMusicMuted] = useState<boolean>(() => audio.isMusicMuted());
  const [, setAssetsVersion] = useState<number>(0);
  const [storyState, setStoryState] = useState<StoryRuntimeState>(() => ({
    activeScript: null,
    lineIndex: 0,
    phase: 'idle',
    history: [],
    selectedChoice: 0,
  }));
  /** M2: pending perk 3-choice (floor/boss transitions). */
  const [perkOffer, setPerkOffer] = useState<PerkOffer | null>(null);
  /** V1-Tier1: 圣殿常驻 NPC 轻量对白气泡（hub:npc_talk，不暂停不进 cutscene）。 */
  const [hubTalk, setHubTalk] = useState<{ npcId: string; name: string; zh: string; en: string } | null>(null);

  const metaRef = useRef<MetaProgress>(meta);
  metaRef.current = meta;
  // V1-Tier1: hub speech bubble auto-dismisses after 6s (pure UI, no pause).
  useEffect(() => {
    if (!hubTalk) return;
    const timer = window.setTimeout(() => setHubTalk(null), 6000);
    return () => window.clearTimeout(timer);
  }, [hubTalk]);
  /** M5-A: achievement runtime (created in the engine effect, see below). */
  const achievementManagerRef = useRef<AchievementManager | null>(null);
  const storyManagerRef = useRef<StoryManager | null>(null);
  const storyStateRef = useRef<StoryRuntimeState>(storyState);
  storyStateRef.current = storyState;
  const [activeEvent, setActiveEvent] = useState<StoryEventDef | null>(null);

  /** E2-b: CutsceneDirector runtime state (three-mode CutsceneOverlay). */
  const [cutsceneState, setCutsceneState] = useState<CutsceneState>(() => ({
    activeScript: null,
    beatIndex: 0,
    phase: 'idle',
    history: [],
    selectedChoice: 0,
    holdRemainingMs: null,
    visibleChoices: [],
  }));
  const cutsceneRef = useRef<CutsceneDirector | null>(null);
  /** Mutex gate: BuildManager perk 3-choice open → cutscene starts queue up. */
  const perkOpenRef = useRef<boolean>(false);
  /** E2-b: title-screen campaign select (30 acts + heritage loadout). */
  const [campaignSelectOpen, setCampaignSelectOpen] = useState<boolean>(false);
  /** V1-Playtest-Fix: 从圣所/局内打开选幕时压的引擎暂停标记（关闭时弹回）。 */
  const campaignSelectPauseRef = useRef<boolean>(false);
  /** V1-A M3: shrine / forge run overlays (engine holds the pause). */
  const [shrineOffer, setShrineOffer] = useState<{ shrine: ShrineDef; used: boolean } | null>(null);
  const [forgeOpen, setForgeOpen] = useState<boolean>(false);
  const [forgeTick, setForgeTick] = useState<number>(0);
  /** V1-B: bag/equipment overlay (engine holds the 'inventory' pause). */
  const [inventoryOpen, setInventoryOpen] = useState<boolean>(false);
  const [inventoryTick, setInventoryTick] = useState<number>(0);
  /** V1-Exploration-Loop: 新装备/武器/证物未读数（拾取累加，打开背包清零；纯 UI 状态，不入存档）。 */
  const [lootUnread, setLootUnread] = useState<number>(0);
  const availableRelicIds = useMemo(() => RELICS.map((r) => r.id), []);
  // V1-Mystery-Board: 第一卷主线指引（选幕弹窗顶部 + 圣所大厅指引条共用）。
  const vol1Objective = useMemo(() => vol1NextObjective(meta), [meta]);

  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  const hubModalRef = useRef<HubModalType>(hubModal);
  hubModalRef.current = hubModal;

  const mapOpenRef = useRef<boolean>(mapOpen);
  mapOpenRef.current = mapOpen;

  const lastActiveScreenRef = useRef<'HUB' | 'PLAYING'>('PLAYING');

  // V1-hotfix（试玩 P0）：DOM 按钮点击后残留焦点，战斗中 Space 冲刺的
  // keyup 会被浏览器当成对那个按钮的点击（误暂停/误返回大厅）。
  // 每次进入游玩态的转场都主动抹掉 activeElement 焦点。
  const blurActiveElement = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  const handleMetaUpdate = useCallback((next: MetaProgress) => {
    metaRef.current = next; // sync BEFORE React re-renders (StoryManager reads it)
    setMeta(next);
    saveMetaProgress(next);
    engineRef.current?.updateMeta(next);
    achievementManagerRef.current?.evaluate(); // M5-A: meta-driven achievements
  }, []);

  /** E2-b: heritage relic loadout edits from the title campaign select (v4 meta). */
  const handleUpdateHeritage = useCallback(
    (relicIds: string[]) => {
      handleMetaUpdate({ ...metaRef.current, heritageRelics: relicIds });
    },
    [handleMetaUpdate],
  );

  /** V1-Playtest-Fix: 选幕弹窗提到 App 顶层 —— 标题页与圣所都能打开。 */
  const handleOpenCampaignSelect = useCallback(() => {
    audio.uiClick();
    const cur = screenRef.current;
    if (cur === 'PLAYING' || cur === 'HUB') {
      engineRef.current?.pushPause('modal');
      campaignSelectPauseRef.current = true;
    } else {
      campaignSelectPauseRef.current = false;
    }
    setCampaignSelectOpen(true);
  }, []);

  const handleCloseCampaignSelect = useCallback(() => {
    audio.uiClick();
    setCampaignSelectOpen(false);
    if (campaignSelectPauseRef.current) {
      campaignSelectPauseRef.current = false;
      engineRef.current?.popPause('modal');
    }
    // V1-hotfix: 选幕弹窗切回游玩时抹掉残留按钮焦点。
    blurActiveElement();
  }, [blurActiveElement]);

  /** E2-b: launch a campaign act from the title campaign select. */
  const handleStartCampaignAct = useCallback((act: number) => {
    setCampaignSelectOpen(false);
    campaignSelectPauseRef.current = false;
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setPerkOffer(null);
    setActiveEvent(null);
    lastActiveScreenRef.current = 'PLAYING';
    setScreen('PLAYING');
    blurActiveElement(); // V1-hotfix: 进战斗前抹掉残留按钮焦点
    engineRef.current?.startCampaignAct(act, metaRef.current.heritageRelics);
  }, [blurActiveElement]);

  /** Cutscene ↔ BuildManager mutex: when the perk 3-choice closes, release
   * the director gate so queued cutscene starts fire. */
  useEffect(() => {
    perkOpenRef.current = perkOffer !== null;
    if (!perkOffer) cutsceneRef.current?.notifyGateReleased();
  }, [perkOffer]);

  const handleSelectHero = useCallback(
    (heroId: HeroId) => {
      setMeta((prev) => {
        const next: MetaProgress = { ...prev, selectedHero: heroId };
        metaRef.current = next;
        saveMetaProgress(next);
        engineRef.current?.updateMeta(next);
        return next;
      });
    },
    []
  );

  useEffect(() => {
    preloadGameAssets();
    const unsubAssets = onAssetsLoaded(() => {
      setAssetsVersion((v) => v + 1);
    });
    const unsubLang = subscribeLanguage(() => {
      engineRef.current?.refreshLanguage();
    });
    return () => {
      unsubAssets();
      unsubLang();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, loadMetaProgress(), {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onOpenModal: (modal) => {
        setMapOpen(false);
        setHubModal(modal);
        engine.pushPause('modal');
      },
      onRunEnd: (summary) => {
        setMapOpen(false);
        setHubModal(null);
        setPerkOffer(null);
        setActiveEvent(null);
        setRunSummary(summary);
        setScreen(summary.victory ? 'VICTORY' : 'GAME_OVER');
        blurActiveElement(); // V1-Combat-Juice: 结算面板拒收残留按钮焦点
      },
      onToggleMap: () => {
        if (screenRef.current !== 'PLAYING' || hubModalRef.current) return;
        const nextOpen = !mapOpenRef.current;
        setMapOpen(nextOpen);
        if (nextOpen) engine.pushPause('map');
        else engine.popPause('map');
        audio.uiClick();
      },
      onTogglePause: () => {
        if (mapOpenRef.current) {
          setMapOpen(false);
          engine.popPause('map');
          return;
        }
        if (hubModalRef.current) {
          setHubModal(null);
          engine.popPause('modal');
          return;
        }
        const cur = screenRef.current;
        if (cur === 'PLAYING' || cur === 'HUB') {
          lastActiveScreenRef.current = cur;
          engine.pushPause('pause');
          setScreen('PAUSED');
        } else if (cur === 'PAUSED') {
          engine.popPause('pause');
          setScreen(lastActiveScreenRef.current);
        }
      },
      onMetaUpdate: (nextMeta) => {
        metaRef.current = nextMeta;
        setMeta(nextMeta);
        saveMetaProgress(nextMeta);
        achievementManagerRef.current?.evaluate(); // M5-A
      },
    });

    engineRef.current = engine;

    // M5-A: achievement runtime — LocalAchievementProvider mirrors unlocks
    // into meta.unlockedAchievements; the provider seam swaps to steamworks-rs
    // in the M5 Steam build without touching this wiring.
    const achievementManager = new AchievementManager({
      provider: new LocalAchievementProvider(),
      getMeta: () => metaRef.current,
      commitUnlock: (ids) => {
        const next: MetaProgress = { ...metaRef.current, unlockedAchievements: ids };
        metaRef.current = next;
        setMeta(next);
        saveMetaProgress(next);
        engineRef.current?.updateMeta(next);
      },
      bus: gameBus,
    });
    achievementManager.init(); // retroactive unlocks for existing saves
    achievementManagerRef.current = achievementManager;

    // Story runtime (M1): subscribes to gameBus, drives StoryOverlay.
    const storyManager = new StoryManager({
      getMeta: () => metaRef.current,
      commitMeta: (next) => {
        // StoryManager works on a structural subset; getMeta() always returns
        // the full MetaProgress, so this cast is sound.
        const full = next as MetaProgress;
        metaRef.current = full; // sync BEFORE React re-renders — finish() reads it right after choose()
        setMeta(full);
        saveMetaProgress(full);
        engineRef.current?.updateMeta(full);
        achievementManagerRef.current?.evaluate(); // M5-A
      },
      requirePause: (pause) => {
        if (pause) engineRef.current?.pushPause('story');
        else engineRef.current?.popPause('story');
      },
      lang: 'zh',
    });
    storyManager.bindBus(gameBus, { requirePause: (p) => p ? engineRef.current?.pushPause('story') : engineRef.current?.popPause('story') });
    const unsubStory = storyManager.subscribe(setStoryState);
    storyManagerRef.current = storyManager;

    // E2-b CutsceneDirector: three-mode act cutscenes (CutsceneOverlay).
    // Pause rides the engine's named 'cutscene' stack; the gate defers starts
    // while a BuildManager perk 3-choice is open (queue → notifyGateReleased).
    const cutsceneDirector = new CutsceneDirector({
      getMeta: () => metaRef.current,
      commitMeta: (next) => {
        const full = next as MetaProgress;
        metaRef.current = full; // sync BEFORE re-render — choose()/finish() read it right after
        setMeta(full);
        saveMetaProgress(full);
        engineRef.current?.updateMeta(full);
        achievementManagerRef.current?.evaluate(); // M5-A
      },
      requirePause: (pause) => {
        if (pause) engineRef.current?.pushPause('cutscene');
        else engineRef.current?.popPause('cutscene');
      },
      gate: () => perkOpenRef.current,
      bus: gameBus,
    });
    cutsceneRef.current = cutsceneDirector;
    const unsubCutscene = cutsceneDirector.subscribe(setCutsceneState);

    // Campaign act entered → act intro (cinematic).
    const unsubActEntered = gameBus.on('campaign:act_entered', ({ act }) => {
      const script = cutsceneDirector.scriptForAct(act, 'act_intro');
      if (script) cutsceneDirector.play(script);
    });
    // Campaign boss room entered → boss_entrance cutscene.
    const unsubBossRoom = gameBus.on('room:entered', ({ type }) => {
      if (type !== 'boss') return;
      const engine = engineRef.current;
      const act = engine?.currentCampaignAct;
      if (!engine?.isCampaignRun || act === null || act === undefined) return;
      const script = cutsceneDirector.scriptForAct(act, 'boss_intro');
      if (script) cutsceneDirector.play(script);
    });
    // Act boss defeated → boss_outro (letterbox_banner), chained into the act
    // outro (cinematic). The outro's own `next` chain is stripped: the NEXT
    // act's intro plays on that act's entry (scriptForAct once-gating), not
    // here mid-run.
    const unsubBossDef = gameBus.on('campaign:boss_defeated', ({ act }) => {
      const bossOutro = cutsceneDirector.scriptForAct(act, 'boss_outro');
      const outro = cutsceneDirector.scriptForAct(act, 'act_outro');
      // V3-A: Act 29 (boss_overlord) replay — both outros already seen-gated,
      // so an UNSEEN ending still plays directly (endings stay re-reachable).
      if (act === 29 && !bossOutro && !outro) {
        const endingId = resolveEndingForMeta(metaRef.current);
        if (!metaRef.current.seenEndings.includes(endingId)) {
          cutsceneDirector.playById(`ending_${endingId}`);
        }
        return;
      }
      if (bossOutro) {
        cutsceneDirector.play(outro ? { ...bossOutro, next: outro.id } : { ...bossOutro });
      } else if (outro) {
        const { next: _stripped, ...outroOnly } = outro;
        cutsceneDirector.play(outroOnly);
      }
    });
    // V3-A: Act 29 finale — when the act's last outro script ends (normal
    // advance AND skip), resolveEnding picks abyss → hero → tragic →
    // redemption and the matching ending cutscene plays via the director,
    // recording `seenEndings`. Fires once per unseen ending (replays gate on
    // seenEndings; the boss_defeated handler covers the already-seen case).
    const unsubCutsceneEnded = gameBus.on('cutscene:ended', ({ scriptId }) => {
      if (scriptId !== 'act29_outro' && scriptId !== 'act29_boss_outro') return;
      const endingId = resolveEndingForMeta(metaRef.current);
      if (!metaRef.current.seenEndings.includes(endingId)) {
        cutsceneDirector.playById(`ending_${endingId}`);
      }
    });
    // Story NPC [E] → its registry script (playById: replay is allowed).
    const unsubNpcCut = gameBus.on('cutscene:npc_interact', ({ scriptId }) => {
      cutsceneDirector.playById(scriptId);
    });
    // V1-Tier1: 圣殿常驻 NPC [E] → 轻量对白气泡（6s 自动消散，不暂停）。
    const unsubHubTalk = gameBus.on('hub:npc_talk', (payload) => {
      setHubTalk(payload);
    });
    // V2-A: act-clear Sanctuary return → hub interlude (once-gated via
    // seenScripts: vol-1 acts 03/09 already chain off their outros and dedupe;
    // acts 13/19 fire here for hub_after_act13 / hub_after_act19).
    // V3-A: Act 30 (终章试炼通关) → the two after-credit epilogues chained
    // back-to-back (once-gated; epilogue_act30_new_oath unlocks NG+/rush 3档).
    const unsubHubInterlude = gameBus.on('campaign:hub_interlude', ({ act }) => {
      if (act === 30) {
        const seen = () => metaRef.current.seenScripts;
        const farewell = cutsceneDirector.scriptById('epilogue_act30_farewell');
        const newOath = cutsceneDirector.scriptById('epilogue_act30_new_oath');
        if (farewell && !seen().includes(farewell.id)) {
          cutsceneDirector.play(newOath ? { ...farewell, next: newOath.id } : { ...farewell });
        } else if (newOath && !seen().includes(newOath.id)) {
          cutsceneDirector.play(newOath);
        }
        return;
      }
      const script = cutsceneDirector.scriptForAct(act, 'hub_interlude');
      if (script) cutsceneDirector.play(script);
    });
    // V2-A: hidden rift [E] → hiddenIntro (boss_entrance card; the P1 name
    // rule shows the first non-ash speaker name = 霜镜女妖·白魇 / Pale Mare).
    const unsubHiddenEngage = gameBus.on('campaign:hidden_boss_engaged', ({ act }) => {
      const script = cutsceneDirector.scriptForAct(act, 'hidden_intro');
      if (script) cutsceneDirector.play(script);
    });
    // V1-A M3: 圣像 [E] → ShrineModal (engine holds the 'shrine' pause; the
    // App pops it on close via engine.closeShrine()).
    const unsubShrine = gameBus.on('shrine:offer', ({ shrineId, used }) => {
      const offer = engine.shrineOffer(shrineId);
      if (offer) setShrineOffer({ shrine: offer.shrine, used });
    });
    // V1-A M3: 熔炉 [E] → ForgeModal (engine holds the 'forge' pause).
    const unsubForge = gameBus.on('forge:offer', () => {
      setForgeTick((t) => t + 1);
      setForgeOpen(true);
    });
    // V1-B: 背包 [I] → InventoryModal (engine holds the 'inventory' pause;
    // the engine-side [I] close emits 'inventory:closed' to sync this state).
    const unsubInvOpen = gameBus.on('inventory:open', () => {
      setInventoryTick((t) => t + 1);
      setInventoryOpen(true);
      setLootUnread(0); // V1-Exploration-Loop: 打开背包即清零未读徽标
    });
    // V1-Exploration-Loop: 新装备/武器/证物入包 → HUD 背包按钮未读徽标累加。
    const unsubLootUnread = gameBus.on('loot:unread', () => {
      setLootUnread((c) => Math.min(99, c + 1));
    });
    const unsubInvClosed = gameBus.on('inventory:closed', () => setInventoryOpen(false));
    // Campaign act clear returns to the sanctuary inside the engine
    // (completeCampaignAct → enterHub): sync the App screen + overlays.
    const unsubHub = gameBus.on('hub:entered', () => {
      setMapOpen(false);
      setHubModal(null);
      setPerkOffer(null);
      setActiveEvent(null);
      setRunSummary(null);
      lastActiveScreenRef.current = 'HUB';
      setScreen('HUB');
    });
    // V1-D: 圣所 Boss Rush 门直接开连战 run —— 同步切到 PLAYING 屏。
    // V1-hotfix：补齐 lastActiveScreenRef（此前漏更 → 暂停恢复掉回 HUB）
    // 与 campaignSelectOpen 关闭。
    const unsubRush = gameBus.on('bossrush:started', () => {
      lastActiveScreenRef.current = 'PLAYING';
      setScreen('PLAYING');
      setHubModal(null);
      setMapOpen(false);
      setCampaignSelectOpen(false);
      setPerkOffer(null);
      setActiveEvent(null);
      setRunSummary(null);
    });
    // V1-hotfix：任意新局（含圣所门直进地牢）都同步 PLAYING 屏 + 关全部
    // 弹窗 —— 此前圣所门直进不切屏，暂停恢复后掉回 HUB。
    const unsubRun = gameBus.on('run:started', () => {
      lastActiveScreenRef.current = 'PLAYING';
      setScreen('PLAYING');
      setHubModal(null);
      setMapOpen(false);
      setCampaignSelectOpen(false);
      setPerkOffer(null);
      setActiveEvent(null);
      setRunSummary(null);
    });

    // DEV-only M2/E2 screenshot/debug hooks (stripped from production builds).
    if (import.meta.env.DEV) {
      (window as unknown as { __m2dev: Record<string, (...a: unknown[]) => unknown> }).__m2dev = {
        offerPerk: () => {
          const offer = engine.build.offerPerkChoices('floor');
          if (offer) gameBus.emit('perk:offer', offer);
          return offer ? 'offered' : 'pool empty';
        },
        grantRelic: (id: unknown) => {
          const ok = engine.build.addRelic(String(id));
          engine.build.rebuild();
          return ok ? `granted ${String(id)}` : 'failed';
        },
        grantRandomRelic: () => engine.build.grantRandomRelic()?.id ?? 'none',
        teleportToRoom: (type: unknown) => String(engine.devTeleportToRoom(type as RoomType)),
        jumpSegment: (n?: unknown) => String(engine.devJumpSegment((Number(n) || 1) as 1 | 2 | 3)),
        spawnFragment: (fid: unknown) => {
          engine.devSpawnFragmentAtPlayer(String(fid));
          return `spawned ${String(fid)}`;
        },
        /* ---- E2-b campaign / cutscene hooks ---- */
        playCutscene: (id: unknown) => (cutsceneDirector.playById(String(id)) ? `playing ${String(id)}` : 'blocked or not found'),
        endCutscene: () => {
          cutsceneDirector.skip();
          return 'skipped';
        },
        openCampaignSelect: () => {
          handleOpenCampaignSelect();
          return 'campaign select open';
        },
        closeCampaignSelect: () => {
          handleCloseCampaignSelect();
          return 'campaign select closed';
        },
        /* ---- V1-Playtest-Fix: 背包武器仓 + Boss 视觉层 QA hooks ---- */
        grantBagWeapon: (weaponId?: unknown) =>
          String(engine.devGrantBagWeapon(weaponId ? String(weaponId) : undefined)),
        equipBagWeapon: (uid?: unknown, hand?: unknown) =>
          String(engine.equipBagWeaponToHand(String(uid), (Number(hand) || 0) === 1 ? 1 : 0)),
        swapHands: () => String(engine.swapHands()),
        salvageBagWeapon: (uid?: unknown) => JSON.stringify(engine.salvageBagWeaponByUid(String(uid))),
        bagWeapons: () => JSON.stringify(engine.inventoryState().bagWeapons),
        bossTelegraph: (kind?: unknown) => String(engine.devBossTelegraph(kind ? String(kind) : 'charge')),
        bossPhasePulse: () => String(engine.devBossPhasePulse()),
        startCampaignAct: (act: unknown) => {
          setCampaignSelectOpen(false);
          setRunSummary(null);
          setPerkOffer(null);
          setActiveEvent(null);
          setMapOpen(false);
          setHubModal(null);
          lastActiveScreenRef.current = 'PLAYING';
          setScreen('PLAYING');
          return String(engine.startCampaignAct(Number(act), metaRef.current.heritageRelics));
        },
        spawnEliteAtPlayer: (type?: unknown) => String(engine.devSpawnEliteAtPlayer(type ? (String(type) as never) : undefined)),
        spawnNpcAtPlayer: (id?: unknown) => String(engine.devSpawnNpcAtPlayer(id ? String(id) : undefined)),
        enemyInfo: () => JSON.stringify(engine.devEnemyInfo()),
        /* direct engine handle for DEV staging (QA screenshots) */
        engine: () => engine,
        /* ---- V1-A M3 staging: 圣像 / 熔炉 / 煤球 / 演出 ---- */
        grantCoins: (n?: unknown) => {
          engine.addRunCoins(Number(n) || 100);
          return `coins +${Number(n) || 100}`;
        },
        prayShrine: (id?: unknown) => String(engine.prayShrine(String(id ?? 'shrine_war'))),
        smashShrine: (id?: unknown) => String(engine.smashShrine(String(id ?? 'shrine_war'))),
        reforgeWeapon: (i?: unknown, slot?: unknown, keep?: unknown) =>
          String(engine.reforgeWeapon(Number(i) || 0, slot === undefined ? undefined : Number(slot), Boolean(keep))),
        catFx: (fx?: unknown) => {
          engine.cutsceneFx((fx ?? {}) as { shake?: number; flash?: boolean; hitstopMs?: number });
          return 'fx fired';
        },
        catInfo: () => JSON.stringify(engine.devCatInfo()),
        /* ---- V1-B M3-C staging: 背包 / 掉落 / 每日挑战 ---- */
        grantGear: (id?: unknown) => String(engine.devGrantEquipment(String(id))),
        grantConsumable: (id?: unknown, n?: unknown) =>
          String(engine.devGrantConsumable(String(id), Number(n) || 1)),
        grantKeyItem: (id?: unknown) => String(engine.devGrantKeyItem(String(id))),
        openInventory: () => {
          engine.openInventory();
          return 'inventory open';
        },
        closeInventory: () => {
          engine.closeInventory();
          return 'inventory closed';
        },
        clearActsUpTo: (n?: unknown) => {
          const upto = Math.max(1, Math.min(30, Number(n) || 3));
          const acts = Array.from({ length: upto }, (_, i) => i + 1);
          handleMetaUpdate({
            ...metaRef.current,
            clearedActs: acts,
            maxUnlockedAct: Math.max(metaRef.current.maxUnlockedAct, upto + 1),
            currentAct: upto + 1,
          });
          return `acts 1..${upto} cleared`;
        },
        startDailyRun: () => {
          lastActiveScreenRef.current = 'PLAYING';
          setScreen('PLAYING');
          return String(engine.startDailyRun());
        },
        openDaily: () => {
          handleOpenHubModal('daily');
          return 'daily modal open';
        },
        dailyInfo: () => JSON.stringify(engine.devDailyInfo()),
      };
    }

    // M2 step ④: event rooms → EventOverlay. V1-A campaign: the room's
    // act-bundle event (ACT_BUNDLES[act].events, placed by the dungeon gen);
    // arena floors keep the classic random-pick flow. Story/cutscene mutex:
    // defer while another script plays (room:entered fires once per room).
    const unsubEventRoom = gameBus.on('room:entered', ({ type, roomId, floorId }) => {
      if (type !== 'event') return;
      const sm = storyManagerRef.current;
      if (!sm || storyStateRef.current.activeScript) return; // story-mutex
      if (engine.isCampaignRun) {
        const def = engine.campaignEventForRoom(roomId);
        if (!def || metaRef.current.seenScripts.includes(def.id)) return;
        engineRef.current?.pushPause('event');
        setActiveEvent(def);
        return;
      }
      const act = Number(floorId.split('-')[0]) as 1 | 2 | 3;
      const seen = metaRef.current.seenScripts;
      const pool = (EVENTS_BY_ACT[act] || []).filter((e) => !seen.includes(e.id));
      if (pool.length === 0) return;
      const def = pool[Math.floor(Math.random() * pool.length)];
      engineRef.current?.pushPause('event');
      setActiveEvent(def);
    });

    // M2 build runtime: perk offers on floor transitions & boss kills.
    const unsubBuildBind = engine.build.bindBus(gameBus, {
      requirePause: (p) => (p ? engineRef.current?.pushPause('perk') : engineRef.current?.popPause('perk')),
    });
    const unsubPerkOffer = gameBus.on('perk:offer', (offer) => setPerkOffer(offer));

    return () => {
      unsubStory();
      unsubPerkOffer();
      unsubBuildBind();
      unsubCutscene();
      unsubActEntered();
      unsubBossRoom();
      unsubBossDef();
      unsubNpcCut();
      unsubHubTalk();
      unsubHubInterlude();
      unsubHiddenEngage();
      unsubShrine();
      unsubForge();
      unsubInvOpen();
      unsubLootUnread();
      unsubInvClosed();
      unsubHub();
      unsubRush();
      unsubRun();
      achievementManagerRef.current?.dispose();
      achievementManagerRef.current = null;
      gameBus.clear();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  /** M2: resolve the perk 3-choice (pause released by BuildManager.pickPerk). */
  const handlePerkPick = useCallback((id: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    const res = engine.build.pickPerk(id);
    if (res.shieldRefill > 0) engine.grantPerkShieldRefill();
    setPerkOffer(null);
  }, []);

  /** V1-A: shrine-echo bonus reroll — redraw the CURRENT perk 3-choice. */
  const handlePerkReroll = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const next = engine.build.rerollCurrentOffer();
    if (next) setPerkOffer(next);
  }, []);

  /** V1-A: shared engine FX channel for CutsceneOverlay line effects. */
  const handleCutsceneFx = useCallback((fx: { shake?: number; flash?: boolean; hitstopMs?: number }) => {
    engineRef.current?.cutsceneFx(fx);
  }, []);

  /* ------------------ V1-Live-Stage: 实机演剧接线（仅卷一 cinematic/boss_entrance） ------------------
   * 1) 随 CutsceneState 逐拍同步 engine.setCutsceneStageBeat（说话者/effect），
   *    引擎侧在「仅 cutscene 暂停」时 60fps 演剧：推镜/对视/手势/气泡/符文波；
   * 2) 过场结束（activeScript → null）时保留 520ms 黑边滑出窗口，上下窄电影
   *    黑边平滑收起后卸载 —— 镜头回弹与战斗无缝衔接，零幻灯片残影。 */
  const [stageExitBars, setStageExitBars] = useState(false);
  const priorStageScriptRef = useRef<{ act: number; presentation: string } | null>(null);
  /** V1-Live-Stage 收口（bigger Review）：卷一实机演剧期间淡出 GameHud ——
   * 8vh 黑边不再裁半血条/武器栏，旧 bossIntro 卡也不与新名牌重叠露头。 */
  const liveStageHudHidden = Boolean(
    cutsceneState.activeScript && isVol1LiveStage(cutsceneState.activeScript.act, cutsceneState.activeScript.presentation),
  );

  useEffect(() => {
    const script = cutsceneState.activeScript;
    if (script) {
      priorStageScriptRef.current = isVol1LiveStage(script.act, script.presentation)
        ? { act: script.act, presentation: script.presentation }
        : null;
      setStageExitBars(false);
      const beat = script.beats[cutsceneState.beatIndex];
      const lineBeat = beat && beat.kind === 'line' ? beat : null;
      engineRef.current?.setCutsceneStageBeat({
        active: isVol1LiveStage(script.act, script.presentation),
        act: script.act,
        presentation: script.presentation,
        speakerId: lineBeat?.speakerId,
        effect: lineBeat?.effect,
      });
    } else {
      engineRef.current?.setCutsceneStageBeat(null);
      if (priorStageScriptRef.current) {
        priorStageScriptRef.current = null;
        setStageExitBars(true);
        const t = window.setTimeout(() => setStageExitBars(false), 520);
        return () => window.clearTimeout(t);
      }
    }
  }, [cutsceneState]);

  /** ForgeModal props snapshot (re-read per forgeTick remount). */
  const forgeSnapshot = forgeOpen && screen === 'PLAYING' ? engineRef.current?.forgeState() : null;

  /** V1-B InventoryModal props snapshot (re-read per inventoryTick action). */
  const inventorySnapshot =
    inventoryOpen && engineRef.current ? engineRef.current.inventoryState() : null;
  const inventoryWeapons =
    inventoryOpen && engineRef.current ? engineRef.current.inventoryWeapons() : [];

  /** V1-A M3: 圣像双选结算 (pray / smash both close + release the 'shrine' pause). */
  const handleShrineClose = useCallback(() => {
    engineRef.current?.closeShrine();
    setShrineOffer(null);
  }, []);

  /** V1-B: bag overlay close ([I] toggle / Esc / button — all idempotent). */
  const handleInventoryClose = useCallback(() => {
    engineRef.current?.closeInventory();
    setInventoryOpen(false);
    blurActiveElement(); // V1-hotfix: 关背包切回游玩时抹掉残留按钮焦点
  }, [blurActiveElement]);

  /** V1-B: start today's daily challenge (Act 03 gate checked engine-side). */
  const handleStartDailyRun = useCallback(() => {
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setPerkOffer(null);
    setActiveEvent(null);
    lastActiveScreenRef.current = 'PLAYING';
    setScreen('PLAYING');
    blurActiveElement(); // V1-hotfix: 进战斗前抹掉残留按钮焦点
    engineRef.current?.startDailyRun();
  }, [blurActiveElement]);

  const handleStartRun = useCallback((startFloorIndex: number = 0, startingCoins: number = 0) => {
    // Prologue fires first; the act-1 intro arrives via floor:entered during
    // startNewRun and is queued by StoryManager until the prologue finishes.
    storyManagerRef.current?.maybeTrigger('prologue');
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setPerkOffer(null);
    setActiveEvent(null);
    lastActiveScreenRef.current = 'PLAYING';
    setScreen('PLAYING');
    blurActiveElement(); // V1-hotfix: 进战斗前抹掉残留按钮焦点
    engineRef.current?.startNewRun(startFloorIndex, startingCoins);
  }, [blurActiveElement]);

  const handleHubEnterCrypt = useCallback(() => {
    if (meta.unlockedBiomes.length > 1) {
      setHubModal('crypt_gate');
      engineRef.current?.pushPause('modal');
    } else {
      handleStartRun(0, 0);
    }
  }, [meta.unlockedBiomes.length, handleStartRun]);

  const handleEnterHub = useCallback(() => {
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setPerkOffer(null);
    setActiveEvent(null);
    lastActiveScreenRef.current = 'HUB';
    setScreen('HUB');
    engineRef.current?.enterHub();
  }, []);

  const handleReturnTitle = useCallback(() => {
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setPerkOffer(null);
    setActiveEvent(null);
    setCampaignSelectOpen(false);
    setScreen('TITLE_MENU');
    engineRef.current?.enterTitleMenu();
  }, []);

  const handlePause = useCallback(() => {
    if (screen === 'PLAYING' || screen === 'HUB') {
      setMapOpen(false);
      lastActiveScreenRef.current = screen;
      engineRef.current?.pushPause('pause');
      setScreen('PAUSED');
    }
  }, [screen]);

  const handleResume = useCallback(() => {
    engineRef.current?.popPause('pause');
    setScreen(lastActiveScreenRef.current);
    blurActiveElement(); // V1-hotfix: 恢复游玩时抹掉暂停菜单按钮焦点
  }, [blurActiveElement]);

  const handleOpenHubModal = useCallback((modal: Exclude<HubModalType, null>) => {
    audio.uiClick();
    setMapOpen(false);
    setHubModal(modal);
    engineRef.current?.pushPause('modal');
  }, []);

  const handleCloseHubModal = useCallback(() => {
    setHubModal(null);
    engineRef.current?.popPause('modal');
    blurActiveElement(); // V1-hotfix: 关圣所弹窗切回游玩时抹掉残留焦点
  }, [blurActiveElement]);

  const handleToggleMap = useCallback(() => {
    if (screen !== 'PLAYING') return;
    audio.uiClick();
    setMapOpen((prev) => {
      const next = !prev;
      if (next) engineRef.current?.pushPause('map');
      else engineRef.current?.popPause('map');
      return next;
    });
  }, [screen]);

  const handleToggleSfx = useCallback(() => {
    setSfxMuted(audio.toggleSfxMute());
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicMuted(audio.toggleMusicMute());
  }, []);

  /* ---- M5-B: user settings (volumes / screen shake / fullscreen) ---- */
  const handleSetVolume = useCallback(
    (kind: 'bgmVolume' | 'sfxVolume', value: number) => {
      const cur = metaRef.current.settings;
      const next = {
        bgmVolume: clampVolumePct(kind === 'bgmVolume' ? value : cur?.bgmVolume),
        sfxVolume: clampVolumePct(kind === 'sfxVolume' ? value : cur?.sfxVolume),
        screenShake: cur?.screenShake ?? true,
      };
      // Live audio gain first (same-tick feedback), then persist via meta.
      audio.setBgmVolume(next.bgmVolume);
      audio.setSfxVolume(next.sfxVolume);
      handleMetaUpdate({ ...metaRef.current, settings: next });
    },
    [handleMetaUpdate],
  );

  const handleToggleScreenShake = useCallback(() => {
    const cur = metaRef.current.settings;
    const next = {
      bgmVolume: clampVolumePct(cur?.bgmVolume),
      sfxVolume: clampVolumePct(cur?.sfxVolume),
      screenShake: !(cur?.screenShake ?? true),
    };
    handleMetaUpdate({ ...metaRef.current, settings: next });
  }, [handleMetaUpdate]);

  // Meta-driven settings → live audio engine (boot + importSave path).
  useEffect(() => {
    audio.setBgmVolume(meta.settings?.bgmVolume ?? 100);
    audio.setSfxVolume(meta.settings?.sfxVolume ?? 100);
  }, [meta.settings?.bgmVolume, meta.settings?.sfxVolume]);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // unsupported platform — button simply does nothing
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    // F11: keep the in-game toggle and the browser shortcut in sync.
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'F11') return;
      e.preventDefault();
      toggleFullscreen();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [toggleFullscreen]);

  const handleToggleAutoAim = useCallback(() => {
    engineRef.current?.toggleAutoAim();
  }, []);

  const hideCursor =
    (screen === 'PLAYING' || screen === 'HUB') &&
    !hubModal &&
    !mapOpen &&
    !inventoryOpen &&
    !storyState.activeScript &&
    !cutsceneState.activeScript &&
    !perkOffer &&
    !activeEvent;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0f1015] select-none">
      {/* Isolated Canvas Container */}
      <div className={`w-full h-full ${hideCursor ? 'cursor-none' : 'cursor-default'}`}>
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Title Screen */}
      {screen === 'TITLE_MENU' && (
        <TitleScreen
          meta={meta}
          campaignSelectOpen={campaignSelectOpen}
          onSelectHero={handleSelectHero}
          onImportSave={handleMetaUpdate}
          settings={meta.settings ?? { bgmVolume: 100, sfxVolume: 100, screenShake: true }}
          isFullscreen={isFullscreen}
          onSetVolume={handleSetVolume}
          onToggleScreenShake={handleToggleScreenShake}
          onToggleFullscreen={toggleFullscreen}
          onStartRun={() => handleStartRun(0, 0)}
          onEnterHub={handleEnterHub}
          onToggleCampaignSelect={handleOpenCampaignSelect}
        />
      )}

      {/* V1-Playtest-Fix: 选幕弹窗提升至 App 顶层 —— 标题页与圣所都能打开，
          根节点强制 pointer-events-auto（鼠标穿透根治）。 */}
      {campaignSelectOpen && (
        <CampaignSelectModal
          campaign={{
            currentAct: meta.currentAct,
            clearedActs: meta.clearedActs,
            maxUnlockedAct: meta.maxUnlockedAct,
            heritageRelics: meta.heritageRelics,
          }}
          lang={lang}
          availableRelicIds={availableRelicIds}
          actBestSeconds={meta.actBestSeconds}
          vol1Objective={vol1Objective}
          onSelectAct={handleStartCampaignAct}
          onUpdateHeritage={handleUpdateHeritage}
          onClose={handleCloseCampaignSelect}
        />
      )}

      {/* Active HUD */}
      {hud && screen !== 'TITLE_MENU' && (
        <div className={`transition-opacity duration-500 ${liveStageHudHidden ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
          <GameHud
          hud={hud}
          sfxMuted={sfxMuted}
          musicMuted={musicMuted}
          onToggleSfx={handleToggleSfx}
          onToggleMusic={handleToggleMusic}
          onToggleAutoAim={handleToggleAutoAim}
          onToggleMap={handleToggleMap}
          onPause={handlePause}
          onSwapWeapon={(idx) => engineRef.current?.swapWeapon(idx)}
          onOpenModal={handleOpenHubModal}
          onOpenInventory={() => engineRef.current?.openInventory()}
          lootUnread={lootUnread}
          dailyUnlocked={engineRef.current?.dailyUnlocked ?? false}
          onEnterDungeon={handleHubEnterCrypt}
          onInteract={() => engineRef.current?.triggerInteract()}
          onTriggerSkill={() => engineRef.current?.triggerSkill()}
          hubCurrentAct={hud.mode === 'HUB' ? meta.currentAct : null}
          hubClearedCount={meta.clearedActs.length}
          vol1Objective={hud.mode === 'HUB' ? vol1Objective : null}
          onHubStartCampaignAct={handleStartCampaignAct}
          onHubOpenCampaignSelect={handleOpenCampaignSelect}
          />
        </div>
      )}

      {/* V1-Tier1: 圣殿常驻剧情 NPC 轻量对白气泡（不暂停，点击/6s 消散） */}
      {hubTalk && screen !== 'TITLE_MENU' && !cutsceneState.activeScript && (
        <div className="pointer-events-auto fixed bottom-[110px] left-1/2 z-40 w-[min(620px,92vw)] -translate-x-1/2">
          <div
            className="cursor-pointer rounded-lg border border-amber-500/40 bg-[#14131c]/95 px-5 py-3 shadow-[0_0_24px_rgba(245,158,11,0.18)]"
            onClick={() => setHubTalk(null)}
          >
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-amber-300">{hubTalk.name}</span>
              <span className="text-[9px] text-zinc-500">[E] · {lang === 'zh' ? '点击关闭' : 'tap to close'}</span>
            </div>
            <p className="text-[12px] leading-relaxed text-zinc-200">{lang === 'zh' ? hubTalk.zh : hubTalk.en}</p>
          </div>
        </div>
      )}

      {/* Full-Screen Interactive Floor Map */}
      {mapOpen && hud && screen === 'PLAYING' && (
        <FloorMapModal
          hud={hud}
          onClose={handleToggleMap}
          actBriefing={(() => {
            // V1-Mystery-Board: 仅战役 run 中的卷一幕（vol1ActBriefing 对 11+ 幕返回 null）。
            const engine = engineRef.current;
            if (!engine?.isCampaignRun) return null;
            const act = engine.currentCampaignAct;
            const segment = engine.currentCampaignSegment ?? 1;
            return act != null ? vol1ActBriefing(act, segment, meta) : null;
          })()}
        />
      )}

      {/* M2: perk 3-choice (floor/boss transitions; must pick one) */}
      {perkOffer && screen === 'PLAYING' && (
        <PerkChoiceModal offer={perkOffer} onPick={handlePerkPick} onReroll={handlePerkReroll} />
      )}

      {/* V1-A M3: 圣像双选 (pray / smash; engine settles gold, blessings, ambush) */}
      {shrineOffer && screen === 'PLAYING' && (
        <ShrineModal
          shrine={shrineOffer.shrine}
          gold={hud?.coins ?? 0}
          alreadyUsed={shrineOffer.used}
          lang={lang}
          onPray={() => {
            engineRef.current?.prayShrine(shrineOffer.shrine.id);
            handleShrineClose();
          }}
          onSmash={() => {
            engineRef.current?.smashShrine(shrineOffer.shrine.id);
            handleShrineClose();
          }}
          onClose={handleShrineClose}
        />
      )}

      {/* V1-A M3: 重铸熔炉 (affix slots live-effective; keep-old = 保底) */}
      {forgeOpen && screen === 'PLAYING' && forgeSnapshot && (
        <ForgeModal
          weapons={forgeSnapshot.weapons}
          gold={forgeSnapshot.gold}
          volume={forgeSnapshot.volume}
          rerollsUsed={forgeSnapshot.rerollsUsed}
          maxRerolls={forgeSnapshot.maxRerolls}
          lang={lang}
          onReforge={(weaponIndex, slotIndex, keepOld) => {
            engineRef.current?.reforgeWeapon(weaponIndex, slotIndex, keepOld);
            setForgeTick((t) => t + 1);
          }}
          onClose={() => {
            engineRef.current?.closeForge();
            setForgeOpen(false);
          }}
        />
      )}

      {/* Sanctuary Hub Modals (Upgrades / Armory / Chronicle / Crypt Gate / Daily) */}
      <HubModals
        activeModal={hubModal}
        meta={meta}
        onClose={handleCloseHubModal}
        onUpdateMeta={handleMetaUpdate}
        onStartBiomeRun={handleStartRun}
        onStartDailyRun={handleStartDailyRun}
        onHubStartCampaignAct={handleStartCampaignAct}
        onHubOpenCampaignSelect={handleOpenCampaignSelect}
      />

      {/* V1-B M3-C: 背包 / 装备 / 证物 ([I] or HUD button; engine holds the pause) */}
      {inventoryOpen && inventorySnapshot && (
        <InventoryModal
          key={inventoryTick}
          inventory={inventorySnapshot}
          equippedWeapons={inventoryWeapons}
          lang={lang}
          heroId={meta.selectedHero}
          inSanctuary={screen === 'HUB'}
          onEquip={(itemId, slot) => {
            engineRef.current?.equipInventoryItem(itemId, slot);
            setInventoryTick((t) => t + 1);
          }}
          onUnequip={(slot) => {
            engineRef.current?.unequipInventorySlot(slot);
            setInventoryTick((t) => t + 1);
          }}
          onSalvage={(itemId) => {
            engineRef.current?.salvageInventoryItem(itemId);
            setInventoryTick((t) => t + 1);
          }}
          onSalvageDuplicates={() => {
            engineRef.current?.salvageDuplicateInventoryItems();
            setInventoryTick((t) => t + 1);
          }}
          onUseConsumable={(itemId) => {
            engineRef.current?.useInventoryConsumable(itemId);
            setInventoryTick((t) => t + 1);
          }}
          onEquipBagWeapon={(uid, hand) => {
            engineRef.current?.equipBagWeaponToHand(uid, hand);
            setInventoryTick((t) => t + 1);
          }}
          onSwapHands={() => {
            engineRef.current?.swapHands();
            setInventoryTick((t) => t + 1);
          }}
          onSalvageBagWeapon={(uid) => {
            engineRef.current?.salvageBagWeaponByUid(uid);
            setInventoryTick((t) => t + 1);
          }}
          onClose={handleInventoryClose}
        />
      )}

      {/* M5-A: achievement unlock banner (top-right, queued, non-blocking) */}
      <AchievementToast lang={lang} />

      {/* V1-Combat-Juice: 90-mob bestiary first-kill discovery micro-toast
          (top-44 right — staggered below the achievement column, 2.6s) */}
      <BestiaryToast lang={lang} />

      {/* Pause Modal */}
      {screen === 'PAUSED' && !hubModal && !mapOpen && (
        <PauseModal
          mode={lastActiveScreenRef.current}
          autoAim={meta.autoAim}
          musicMuted={musicMuted}
          sfxMuted={sfxMuted}
          meta={meta}
          settings={meta.settings ?? { bgmVolume: 100, sfxVolume: 100, screenShake: true }}
          isFullscreen={isFullscreen}
          onToggleAutoAim={handleToggleAutoAim}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onSetVolume={handleSetVolume}
          onToggleScreenShake={handleToggleScreenShake}
          onToggleFullscreen={toggleFullscreen}
          onImportSave={handleMetaUpdate}
          onResume={handleResume}
          onOpenCodex={() => handleOpenHubModal('chronicle')}
          onRestart={() => handleStartRun(0, 0)}
          onReturnHub={handleEnterHub}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Victory / Game Over Run Summary Modal */}
      {(screen === 'VICTORY' || screen === 'GAME_OVER') && runSummary && (
        <RunSummaryModal
          summary={runSummary}
          onPlayAgain={() => handleStartRun(0, 0)}
          onReturnHub={handleEnterHub}
        />
      )}

      {/* M2 event-room overlay (story/cutscene-mutex: never stack) */}
      {activeEvent && !storyState.activeScript && !cutsceneState.activeScript && (
        <EventOverlay
          event={activeEvent}
          lang={lang}
          onChoose={(choice: StoryEventChoice) => {
            if (engineRef.current?.isCampaignRun) {
              // V1-B: campaign act-bundle events settle through the engine —
              // effect + `set` flags (clue_*/key_*）+ vol-1 event-room reward.
              engineRef.current?.applyCampaignEventChoice(activeEvent.id, {
                id: choice.id,
                effect: choice.effect,
                set: choice.set,
              });
              return;
            }
            engineRef.current?.applyEventEffect(choice.effect);
            if (choice.effect === 'clue') {
              handleMetaUpdate({
                ...metaRef.current,
                storyFlags: {
                  ...metaRef.current.storyFlags,
                  clues: metaRef.current.storyFlags.clues.includes(activeEvent.id)
                    ? metaRef.current.storyFlags.clues
                    : [...metaRef.current.storyFlags.clues, activeEvent.id],
                },
              });
            }
          }}
          onClose={() => {
            handleMetaUpdate({
              ...metaRef.current,
              seenScripts: metaRef.current.seenScripts.includes(activeEvent.id)
                ? metaRef.current.seenScripts
                : [...metaRef.current.seenScripts, activeEvent.id],
            });
            engineRef.current?.popPause('event');
            setActiveEvent(null);
          }}
        />
      )}

      {/* Story cutscene overlay (M1) — deferred while an E2 act cutscene plays */}
      {storyState.activeScript && !cutsceneState.activeScript && (
        <StoryOverlay
          state={storyState}
          lang={lang}
          heroId={meta.selectedHero}
          onAdvance={() => storyManagerRef.current?.advance()}
          onSkip={() => storyManagerRef.current?.skip()}
          onChoose={(c) => storyManagerRef.current?.choose(c)}
          onMoveChoice={(d) => storyManagerRef.current?.moveChoice(d)}
        />
      )}
      {/* E2-b act cutscene overlay — topmost layer */}
      {cutsceneState.activeScript && (
        <CutsceneOverlay
          state={cutsceneState}
          lang={lang}
          onTick={(dtMs) => cutsceneRef.current?.tick(dtMs)}
          onAdvance={() => cutsceneRef.current?.advance()}
          onSkip={() => cutsceneRef.current?.skip()}
          onChoose={(c) => cutsceneRef.current?.choose(c)}
          onMoveChoice={(d) => cutsceneRef.current?.moveChoice(d)}
          onFx={handleCutsceneFx}
        />
      )}
      {/* V1-Live-Stage: 黑边滑出窗口（仅卷一实机演剧结束后 520ms） */}
      {!cutsceneState.activeScript && stageExitBars && (
        <CutsceneOverlay
          state={cutsceneState}
          lang={lang}
          exiting
          onTick={() => {}}
          onAdvance={() => {}}
          onSkip={() => {}}
          onChoose={() => {}}
          onMoveChoice={() => {}}
        />
      )}
    </main>
  );
}
