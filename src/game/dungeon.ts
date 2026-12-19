import type { FragmentId } from './story/fragments';
import { BIOMES, STAGES, TILE_SIZE, WEAPONS } from './data';
import { BiomeId, BiomePalette, PickupItem, RoomDef, RoomType, TileType, WorldProp } from './types';
import { SHRINES, type ShrineId } from './world/shrines';
import { getVol1DungeonTheme } from './world/vol1DungeonThemes';

export interface FragmentPoint {
  id: 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6';
  x: number;
  y: number;
  roomId: number;
  collected?: boolean;
}

export interface GeneratedFloor {
  width: number;
  height: number;
  tiles: TileType[][];
  rooms: RoomDef[];
  props: WorldProp[];
  pickups: PickupItem[];
  /** Story archive fragment interact points on this floor. */
  fragmentPoints: FragmentPoint[];
  spawnX: number;
  spawnY: number;
  biome: BiomePalette;
  themeKey?: string;
  ambientParticle?: string;
  fogTint?: string;
  stageLabel: string;
  isBossStage: boolean;
  bossType?: 'boss_warden' | 'boss_archlich' | 'boss_overlord';
  bossName?: string;
  bossSubtitle?: string;
  isHub: boolean;
}

let nextPropId = 1;
let nextPickupId = 1;

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function createEmptyGrid(w: number, h: number): TileType[][] {
  return Array.from({ length: h }, () => Array<TileType>(w).fill(0));
}

function carveRect(tiles: TileType[][], x: number, y: number, w: number, h: number, val: TileType = 1) {
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) {
      if (ty >= 1 && ty < tiles.length - 1 && tx >= 1 && tx < tiles[0].length - 1) {
        tiles[ty][tx] = val;
      }
    }
  }
}

function surroundWithWalls(tiles: TileType[][]) {
  const h = tiles.length;
  const w = tiles[0].length;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (tiles[y][x] !== 0) continue;
      let touchesFloor = false;
      for (let dy = -1; dy <= 1 && !touchesFloor; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const n = tiles[y + dy][x + dx];
          if (n === 1 || n === 3) {
            touchesFloor = true;
            break;
          }
        }
      }
      if (touchesFloor) {
        tiles[y][x] = 2;
      }
    }
  }
}

export function buildHubWorld(): GeneratedFloor {
  const width = 19;
  const height = 14;
  const tiles = createEmptyGrid(width, height);
  // Warm horizontal oak wooden floor across compact Sanctuary hall (tx 2..16 = 15 tiles wide, ty 4..10 = 7 tiles tall)
  carveRect(tiles, 2, 4, 15, 7, 3);
  // Southern wooden plank corridor exit centered under the hall (tx 8..10 = 3 tiles wide, ty 11..12)
  carveRect(tiles, 8, 11, 3, 2, 3);
  surroundWithWalls(tiles);
  // Clean 2-tile-tall beveled gray-brick north wall across the entire Sanctuary top edge (ty 2..3)
  for (let tx = 1; tx <= 17; tx++) {
    tiles[2][tx] = 2;
    tiles[3][tx] = 2;
  }

  const hubRoom: RoomDef = {
    id: 0,
    gx: 0,
    gy: 0,
    tx: 2,
    ty: 4,
    tw: 15,
    th: 7,
    type: 'start',
    cleared: true,
    discovered: true,
    visited: true,
    active: false,
    wave: 0,
    maxWaves: 0,
    doors: [],
    torches: [
      // North brick wall torches directly above small desk & upper storage chest
      { x: 6.7 * TILE_SIZE, y: 3.12 * TILE_SIZE },
      { x: 12.0 * TILE_SIZE, y: 3.12 * TILE_SIZE },
      // West & East side-wall torches at mid-room height
      { x: 2.08 * TILE_SIZE, y: 7.2 * TILE_SIZE },
      { x: 16.92 * TILE_SIZE, y: 7.2 * TILE_SIZE },
    ],
    connections: [],
  };

  const props: WorldProp[] = [
    // Center-North: Tall Glowing Norse-Rune Stone Portal Arch
    {
      id: nextPropId++,
      type: 'portal_hub',
      x: 9.5 * TILE_SIZE,
      y: 4.05 * TILE_SIZE,
      w: 96,
      h: 44,
      hp: 999,
      maxHp: 999,
      solid: false,
      destructible: false,
      hitFlash: 0,
      label: 'CRYPT GATE',
      interactAction: 'enter_dungeon',
    },
    // Upper-Left Wall: Blazing Stone Forge Hearth
    {
      id: nextPropId++,
      type: 'forge',
      x: 3.18 * TILE_SIZE,
      y: 4.48 * TILE_SIZE,
      w: 62,
      h: 34,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
    },
    // Directly right of Forge: Stone & Iron Blacksmith Tool Bin
    {
      id: nextPropId++,
      type: 'tool_bin',
      x: 4.78 * TILE_SIZE,
      y: 4.55 * TILE_SIZE,
      w: 32,
      h: 26,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
    },
    // Mid-Left: Prominent Glowing Golden Upgrade Anvil on Stone Plinth
    {
      id: nextPropId++,
      type: 'anvil',
      x: 4.35 * TILE_SIZE,
      y: 7.1 * TILE_SIZE,
      w: 52,
      h: 36,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
      label: 'UPGRADE ANVIL',
      interactAction: 'upgrades',
    },
    // Left of Portal Arch: Small Wooden Study Desk with Curled Parchment
    {
      id: nextPropId++,
      type: 'small_desk',
      x: 6.72 * TILE_SIZE,
      y: 4.62 * TILE_SIZE,
      w: 40,
      h: 26,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
    },
    // Right of Portal Arch: Locked Iron Strongbox Chest
    {
      id: nextPropId++,
      type: 'storage_chest',
      x: 11.95 * TILE_SIZE,
      y: 4.62 * TILE_SIZE,
      w: 36,
      h: 24,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
    },
    // Upper-Right Wall: Wide Wooden Weapon Armory Rack (sword, axe, shield, bow, quiver)
    {
      id: nextPropId++,
      type: 'armory',
      x: 14.85 * TILE_SIZE,
      y: 4.68 * TILE_SIZE,
      w: 112,
      h: 30,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
      label: 'WEAPON ARMORY',
      interactAction: 'armory',
    },
    // Bottom-Left Corner: Paired Wooden Chests (tall arched-lid trunk + forward strongbox)
    {
      id: nextPropId++,
      type: 'wood_chest_tall',
      x: 2.62 * TILE_SIZE,
      y: 9.88 * TILE_SIZE,
      w: 30,
      h: 40,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
    },
    {
      id: nextPropId++,
      type: 'storage_chest',
      x: 3.98 * TILE_SIZE,
      y: 10.18 * TILE_SIZE,
      w: 36,
      h: 24,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
    },
    // Lower-Left Bay: Compact Interactive Weapon Testing Dummy
    {
      id: nextPropId++,
      type: 'dummy',
      x: 5.55 * TILE_SIZE,
      y: 10.05 * TILE_SIZE,
      w: 24,
      h: 24,
      hp: 99999,
      maxHp: 99999,
      solid: true,
      destructible: true,
      hitFlash: 0,
      label: 'TEST DUMMY',
      isDummy: true,
    },
    // Bottom-Right Corner: Horizontal Scroll Chronicle Desk + Vertical Parchment Side Table
    {
      id: nextPropId++,
      type: 'scroll_desk',
      x: 14.32 * TILE_SIZE,
      y: 10.18 * TILE_SIZE,
      w: 52,
      h: 26,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
      label: 'CHRONICLE',
      interactAction: 'chronicle',
    },
    {
      id: nextPropId++,
      type: 'side_table',
      x: 16.3 * TILE_SIZE,
      y: 9.3 * TILE_SIZE,
      w: 26,
      h: 62,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
    },
    // V1-D: 誓约碑（下中偏左）——誓约 0–5 难度循环调节（通关第一卷解锁）
    {
      id: nextPropId++,
      type: 'pillar',
      x: 7.3 * TILE_SIZE,
      y: 9.55 * TILE_SIZE,
      w: 26,
      h: 40,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
      label: 'OATH STELE',
      interactAction: 'cycle_oath',
    },
    // V1-D: Boss Rush 入口（下中三连门 · 左）——第一卷 10 Boss 连战（通关 Act 10 解锁）
    {
      id: nextPropId++,
      type: 'portal_hub',
      x: 9.5 * TILE_SIZE,
      y: 9.6 * TILE_SIZE,
      w: 96,
      h: 44,
      hp: 999,
      maxHp: 999,
      solid: false,
      destructible: false,
      hitFlash: 0,
      label: 'BOSS RUSH',
      interactAction: 'start_boss_rush',
    },
    // V2-A: Boss Rush 卷二档入口（中）——Act 11–20 10 Boss 连战（通关 Act 20 解锁）
    {
      id: nextPropId++,
      type: 'portal_hub',
      x: 12.5 * TILE_SIZE,
      y: 9.6 * TILE_SIZE,
      w: 96,
      h: 44,
      hp: 999,
      maxHp: 999,
      solid: false,
      destructible: false,
      hitFlash: 0,
      label: 'BOSS RUSH · VOL.2',
      interactAction: 'start_boss_rush_vol2',
    },
    // V3-A: Boss Rush 卷三终极档入口（右）——Act 21–29 9 Boss 连战
    //（通关 Act 29 解锁；与 Act 30 终章试炼共用同一档）
    {
      id: nextPropId++,
      type: 'portal_hub',
      x: 15.5 * TILE_SIZE,
      y: 9.6 * TILE_SIZE,
      w: 96,
      h: 44,
      hp: 999,
      maxHp: 999,
      solid: false,
      destructible: false,
      hitFlash: 0,
      label: 'BOSS RUSH · VOL.3',
      interactAction: 'start_boss_rush_vol3',
    },
  ];

  return {
    width,
    height,
    tiles,
    rooms: [hubRoom],
    fragmentPoints: [],
    props,
    pickups: [],
    spawnX: 9.05 * TILE_SIZE,
    spawnY: 6.95 * TILE_SIZE,
    biome: BIOMES.catacombs,
    stageLabel: 'SANCTUARY',
    isBossStage: false,
    isHub: true,
  };
}

/**
 * V1-D: Boss Rush vol-1 arena — 单一大 boss 房（火盆四角），玩家出生在房内
 * 南侧（进门即开战）；boss 目录键由引擎在 rush 推进时写入 campaignBossKey。
 * 无战利品宝箱/出口门：补给只在第 5 位 Boss 后（engine.advanceBossRush）。
 */
export function buildBossRushArena(
  bossName: string,
  bossSubtitle: string,
  stageLabel: string = 'BOSS RUSH · VOL.1',
): GeneratedFloor {
  const width = 26;
  const height = 20;
  const tiles = createEmptyGrid(width, height);
  carveRect(tiles, 2, 3, 22, 13, 1); // stone floor hall (tx 2..23, ty 3..15)
  surroundWithWalls(tiles);

  const arenaRoom: RoomDef = {
    id: 0,
    gx: 0,
    gy: 0,
    tx: 3,
    ty: 4,
    tw: 20,
    th: 11,
    type: 'boss',
    cleared: false,
    discovered: true,
    visited: false,
    active: false,
    wave: 0,
    maxWaves: 0,
    doors: [],
    torches: [
      { x: 4.2 * TILE_SIZE, y: 4.4 * TILE_SIZE },
      { x: 21.8 * TILE_SIZE, y: 4.4 * TILE_SIZE },
      { x: 4.2 * TILE_SIZE, y: 13.6 * TILE_SIZE },
      { x: 21.8 * TILE_SIZE, y: 13.6 * TILE_SIZE },
    ],
    connections: [],
  };

  return {
    width,
    height,
    tiles,
    rooms: [arenaRoom],
    fragmentPoints: [],
    props: [],
    pickups: [],
    spawnX: 6.5 * TILE_SIZE,
    spawnY: 13.5 * TILE_SIZE,
    biome: BIOMES.catacombs,
    stageLabel,
    isBossStage: true,
    bossType: 'boss_warden',
    bossName,
    bossSubtitle,
    isHub: false,
  };
}

/**
 * E2: campaign/act segment overrides for the dungeon generator. Absent keys
 * fall through to the STAGES entry for `floorIndex` (arena mode unchanged).
 */
export interface FloorGenOverrides {
  roomCount?: number;
  biomeId?: BiomeId;
  paletteOverride?: BiomePalette;
  themeKey?: string;
  ambientParticle?: string;
  fogTint?: string;
  stageLabel?: string;
  isBossStage?: boolean;
  bossType?: GeneratedFloor['bossType'];
  bossName?: string;
  bossSubtitle?: string;
  /** Fixed combat-room wave count (ActFloorConfig.waves: 2|3). */
  maxWavesOverride?: 2 | 3;
  /** Campaign act segments: no secret rooms, no archive fragment points. */
  noHiddenRooms?: boolean;
  noFragments?: boolean;
  /**
   * V1-A campaign specials (M3 wiring): convert combat rooms into safe
   * interaction rooms — 1 圣像房 + 1 熔炉房 + act event rooms (ids from
   * `ACT_BUNDLES[act].events`). Absent = arena behavior (1 event room).
   */
  specialRooms?: {
    shrine?: number;
    forge?: number;
    eventRooms?: number;
    /** Shrine statue id for this floor's 圣像房 (`SHRINES` key). */
    shrineId?: ShrineId;
    /** Act-bundle event ids to place, one per event room, in order. */
    eventIds?: string[];
  };
}

export function generateDungeonFloor(floorIndex: number, unlockedWeapons: string[]): GeneratedFloor;
export function generateDungeonFloor(floorIndex: number, unlockedWeapons: string[], opts: FloorGenOverrides): GeneratedFloor;
export function generateDungeonFloor(floorIndex: number, unlockedWeapons: string[], opts: FloorGenOverrides = {}): GeneratedFloor {
  const stage = {
    ...STAGES[Math.min(floorIndex, STAGES.length - 1)],
    // E2 campaign overrides (act segments): roomCount/biome/label/boss fields.
    ...(opts.roomCount !== undefined ? { roomCount: opts.roomCount } : {}),
    ...(opts.biomeId !== undefined ? { biome: opts.biomeId } : {}),
    ...(opts.stageLabel !== undefined ? { label: opts.stageLabel } : {}),
    ...(opts.isBossStage !== undefined ? { isBossStage: opts.isBossStage } : {}),
    ...(opts.bossType !== undefined ? { bossType: opts.bossType } : {}),
    ...(opts.bossName !== undefined ? { bossName: opts.bossName } : {}),
    ...(opts.bossSubtitle !== undefined ? { bossSubtitle: opts.bossSubtitle } : {}),
  };
  const biome = opts.paletteOverride ?? BIOMES[stage.biome];

  const cellSpan = 20;
  const gridCells = new Map<string, { gx: number; gy: number; id: number; dist: number; connections: number[] }>();

  const key = (gx: number, gy: number) => `${gx},${gy}`;
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  gridCells.set(key(2, 2), { gx: 2, gy: 2, id: 0, dist: 0, connections: [] });
  const cellList = [gridCells.get(key(2, 2))!];

  let attempts = 0;
  while (cellList.length < stage.roomCount && attempts < 220) {
    attempts++;
    const base = cellList[randInt(0, cellList.length - 1)];
    const [dx, dy] = dirs[randInt(0, 3)];
    const nx = base.gx + dx;
    const ny = base.gy + dy;
    if (nx < 0 || nx > 4 || ny < 0 || ny > 4) continue;
    const nk = key(nx, ny);
    if (gridCells.has(nk)) continue;

    const newCell = {
      gx: nx,
      gy: ny,
      id: cellList.length,
      dist: base.dist + 1,
      connections: [base.id],
    };
    base.connections.push(newCell.id);
    gridCells.set(nk, newCell);
    cellList.push(newCell);
  }

  const sortedByDist = [...cellList].filter((c) => c.id !== 0).sort((a, b) => b.dist - a.dist);
  const endCell = sortedByDist[0];
  const treasureCell = sortedByDist.length > 2 ? sortedByDist[1] : null;
  const merchantCell = sortedByDist.length > 3 ? sortedByDist[2] : null;

  const minGx = Math.min(...cellList.map((c) => c.gx));
  const maxGx = Math.max(...cellList.map((c) => c.gx));
  const minGy = Math.min(...cellList.map((c) => c.gy));
  const maxGy = Math.max(...cellList.map((c) => c.gy));

  const mapW = (maxGx - minGx + 1) * cellSpan + 10;
  const mapH = (maxGy - minGy + 1) * cellSpan + 10;
  const tiles = createEmptyGrid(mapW, mapH);

  const rooms: RoomDef[] = [];
  const props: WorldProp[] = [];
  const pickups: PickupItem[] = [];
  const fragmentPoints: FragmentPoint[] = [];
  let hiddenRoom: RoomDef | null = null;

  const eventCandidates: number[] = [];
  for (const cell of cellList) {
    let type: RoomType = 'combat';
    if (cell.id === 0) type = 'start';
    else if (cell.id === endCell.id) type = stage.isBossStage ? 'boss' : 'portal';
    else if (treasureCell && cell.id === treasureCell.id) type = 'treasure';
    else if (merchantCell && cell.id === merchantCell.id) type = 'merchant';

    const cx = (cell.gx - minGx) * cellSpan + 12;
    const cy = (cell.gy - minGy) * cellSpan + 12;

    let tw = 13;
    let th = 11;
    if (type === 'start' || type === 'treasure' || type === 'merchant') {
      tw = 11;
      th = 9;
    } else if (type === 'boss') {
      tw = 15;
      th = 13;
    } else if (type === 'portal') {
      tw = 13;
      th = 11;
    }

    const tx = cx - Math.floor(tw / 2);
    const ty = cy - Math.floor(th / 2);

    carveRect(tiles, tx, ty, tw, th, 1);

    const torches: Array<{ x: number; y: number }> = [];

    // M2: one event room per floor — a mid-list combat room converted to a
    // safe story encounter (no waves). F3 fragment lives in the 2-1 event room.
    if (type === 'combat') eventCandidates.push(cell.id);

    const cleared = type === 'start' || type === 'treasure' || type === 'merchant';
    const maxWaves =
      type === 'boss'
        ? 1
        : type === 'portal'
          ? 1
          : type === 'combat'
            ? opts.maxWavesOverride ?? (floorIndex >= 3 ? 2 : randInt(1, 2))
            : 0;

    rooms.push({
      id: cell.id,
      gx: cell.gx - minGx,
      gy: cell.gy - minGy,
      tx,
      ty,
      tw,
      th,
      type,
      cleared,
      discovered: cell.id === 0,
      visited: cell.id === 0,
      active: false,
      wave: 0,
      maxWaves,
      doors: [],
      torches,
      connections: [...cell.connections],
    });
  }

  const startRoom = rooms[0];
  for (const cid of startRoom.connections) {
    const r = rooms.find((rm) => rm.id === cid);
    if (r) r.discovered = true;
  }

  const carvedPairs = new Set<string>();
  /* ---- M2: event room conversion (1 per floor; campaign may place more) ---- */
  const special = opts.specialRooms;
  const eventRoomCount = special?.eventRooms ?? 1;
  if (eventCandidates.length > 0 && eventRoomCount > 0) {
    // Spread the chosen rooms across the candidate list so two specials never
    // sit side-by-side in the graph.
    for (let i = 0; i < Math.min(eventRoomCount, eventCandidates.length); i++) {
      const idx = Math.min(
        eventCandidates.length - 1,
        Math.round(((i + 1) * eventCandidates.length) / (eventRoomCount + 1)),
      );
      const evRoom = rooms.find((r) => r.id === eventCandidates[idx]);
      if (!evRoom || evRoom.type !== 'combat') continue;
      evRoom.type = 'event';
      evRoom.cleared = true;
      evRoom.maxWaves = 0;
      const evId = special?.eventIds?.[i];
      if (evId) evRoom.eventId = evId;
    }
  }

  /* ---- V1-A: 圣像房 / 熔炉房 conversion (campaign only) ---- */
  const convertSpecial = (kind: 'shrine' | 'forge', count: number): void => {
    let placed = 0;
    for (const roomId of eventCandidates) {
      if (placed >= count) break;
      const room = rooms.find((r) => r.id === roomId);
      if (!room || room.type !== 'combat') continue;
      room.type = kind;
      room.cleared = true;
      room.maxWaves = 0;
      if (kind === 'shrine') {
        const sid: ShrineId = special?.shrineId ?? SHRINES[(roomId + 1) % SHRINES.length].id;
        room.shrineId = sid;
      }
      placed++;
    }
  };
  if (special) {
    convertSpecial('shrine', special.shrine ?? 0);
    convertSpecial('forge', special.forge ?? 0);
  }

  /* ---- M2: hidden rooms + secret walls (2-2 = floorIndex 4, 3-2 = 7) ---- */
  const HIDDEN_FLOORS: Record<number, true> = { 4: true, 7: true };
  if (!opts.noHiddenRooms && HIDDEN_FLOORS[floorIndex]) {
    const anchor = rooms.reduce((a, b) => (b.tx < a.tx ? b : a), rooms[0]);
    const hw = 11;
    const hh = 9;
    const htx = anchor.tx - hw - 8;
    const hty = anchor.ty;
    carveRect(tiles, htx, hty, hw, hh, 1);
    const corridorY = anchor.ty + Math.floor(anchor.th / 2) - 1;
    const corridorStartX = htx + hw;
    const corridorW = anchor.tx - corridorStartX;
    if (corridorW > 0) carveRect(tiles, corridorStartX, corridorY, corridorW, 3, 1);
    hiddenRoom = {
      id: 9000 + floorIndex,
      gx: 0,
      gy: 0,
      tx: htx,
      ty: hty,
      tw: hw,
      th: hh,
      type: 'treasure',
      hidden: true,
      cleared: true,
      discovered: false,
      visited: false,
      active: false,
      wave: 0,
      maxWaves: 0,
      doors: [],
      torches: [],
      connections: [anchor.id],
    };
    rooms.push(hiddenRoom);
    // secret walls sealing the corridor mouth (removed when unlock condition met)
    for (let i = 0; i < 3; i++) {
      props.push({
        id: nextPropId++,
        type: 'secret_wall',
        x: (anchor.tx - 1) * TILE_SIZE,
        y: (corridorY + i) * TILE_SIZE,
        w: 32,
        h: 32,
        hp: 9999,
        maxHp: 9999,
        solid: true,
        destructible: false,
        hitFlash: 0,
        roomId: anchor.id,
      });
    }
  }

  /* ---- M2: archive fragment points (docs §4) ---- */
  const FRAG_BY_FLOOR: Record<number, FragmentId> = { 0: 'F1', 2: 'F2', 3: 'F3', 4: 'F4', 6: 'F5', 7: 'F6' };
  const fragId = opts.noFragments ? undefined : FRAG_BY_FLOOR[floorIndex];
  if (fragId) {
    const centerOf = (r: RoomDef) => ({
      x: (r.tx + r.tw / 2) * TILE_SIZE,
      y: (r.ty + r.th / 2) * TILE_SIZE,
    });
    let spot: { x: number; y: number; roomId: number } | null = null;
    if (floorIndex === 0) {
      const r = rooms.find((rr) => rr.type === 'combat') || rooms[rooms.length - 1];
      spot = { ...centerOf(r), roomId: r.id };
    } else if (floorIndex === 2) {
      const r = rooms.find((rr) => rr.type === 'boss') || rooms[1];
      spot = { x: (r.tx + r.tw / 2) * TILE_SIZE, y: (r.ty + r.th / 2) * TILE_SIZE, roomId: r.id };
    } else if (floorIndex === 3) {
      const r = rooms.find((rr) => rr.type === 'event') || rooms[1];
      spot = { ...centerOf(r), roomId: r.id };
    } else if (floorIndex === 4 && hiddenRoom) {
      spot = { ...centerOf(hiddenRoom), roomId: hiddenRoom.id };
    } else if (floorIndex === 6) {
      const r = rooms.find((rr) => rr.type === 'event') || rooms[1];
      spot = { ...centerOf(r), roomId: r.id };
    } else if (floorIndex === 7 && hiddenRoom) {
      spot = { ...centerOf(hiddenRoom), roomId: hiddenRoom.id };
    }
    if (spot) fragmentPoints.push({ id: fragId, ...spot });
  }

  for (const room of rooms) {
    for (const cid of room.connections) {
      const pairKey = room.id < cid ? `${room.id}-${cid}` : `${cid}-${room.id}`;
      if (carvedPairs.has(pairKey)) continue;
      carvedPairs.add(pairKey);

      const other = rooms.find((r) => r.id === cid)!;
      const rcx = room.tx + Math.floor(room.tw / 2);
      const rcy = room.ty + Math.floor(room.th / 2);

      if (room.gx !== other.gx) {
        const left = room.gx < other.gx ? room : other;
        const right = room.gx < other.gx ? other : room;
        const startX = left.tx + left.tw;
        const endX = right.tx;
        const midY = rcy;
        carveRect(tiles, startX - 1, midY - 1, endX - startX + 2, 3, 1);

        left.doors.push({ x: (left.tx + left.tw) * TILE_SIZE, y: (midY + 0.5) * TILE_SIZE, horizontal: false });
        right.doors.push({ x: right.tx * TILE_SIZE, y: (midY + 0.5) * TILE_SIZE, horizontal: false });
      } else {
        const top = room.gy < other.gy ? room : other;
        const bottom = room.gy < other.gy ? other : room;
        const startY = top.ty + top.th;
        const endY = bottom.ty;
        const midX = rcx;
        carveRect(tiles, midX - 1, startY - 1, 3, endY - startY + 2, 1);

        top.doors.push({ x: (midX + 0.5) * TILE_SIZE, y: (top.ty + top.th) * TILE_SIZE, horizontal: true });
        bottom.doors.push({ x: (midX + 0.5) * TILE_SIZE, y: bottom.ty * TILE_SIZE, horizontal: true });
      }
    }
  }

  surroundWithWalls(tiles);

  // Mount wall torches strictly onto solid brick wall tiles (never floating on floors or blocking doorways)
  const tryAddWallTorch = (room: RoomDef, tileX: number, tileY: number, worldX: number, worldY: number) => {
    if (tileY >= 0 && tileY < mapH && tileX >= 0 && tileX < mapW && tiles[tileY][tileX] === 2) {
      room.torches.push({ x: worldX, y: worldY });
    }
  };
  for (const room of rooms) {
    const northRow = room.ty - 1;
    const westCol = room.tx - 1;
    const eastCol = room.tx + room.tw;

    // North wall torches (2 on regular rooms, 3-4 on boss arenas)
    tryAddWallTorch(room, room.tx + 2, northRow, (room.tx + 2.5) * TILE_SIZE, (northRow + 0.58) * TILE_SIZE);
    tryAddWallTorch(room, room.tx + room.tw - 3, northRow, (room.tx + room.tw - 2.5) * TILE_SIZE, (northRow + 0.58) * TILE_SIZE);

    // Side wall torches (upper and lower flanks, avoiding middle doorway)
    tryAddWallTorch(room, westCol, room.ty + 2, (westCol + 0.68) * TILE_SIZE, (room.ty + 2.4) * TILE_SIZE);
    tryAddWallTorch(room, eastCol, room.ty + 2, (eastCol + 0.32) * TILE_SIZE, (room.ty + 2.4) * TILE_SIZE);
    tryAddWallTorch(room, westCol, room.ty + room.th - 3, (westCol + 0.68) * TILE_SIZE, (room.ty + room.th - 2.6) * TILE_SIZE);
    tryAddWallTorch(room, eastCol, room.ty + room.th - 3, (eastCol + 0.32) * TILE_SIZE, (room.ty + room.th - 2.6) * TILE_SIZE);
  }

  const weaponPool = WEAPONS.filter((w) => w.id !== 'rusty_revolver');

  for (const room of rooms) {
    const centerX = (room.tx + room.tw / 2) * TILE_SIZE;
    const centerY = (room.ty + room.th / 2) * TILE_SIZE;

    if (room.type === 'start') {
      // Decorative breakable clay pots in start room corners
      props.push(
        {
          id: nextPropId++,
          type: 'pot',
          x: (room.tx + 1.5) * TILE_SIZE,
          y: (room.ty + 1.5) * TILE_SIZE,
          w: 22,
          h: 22,
          hp: 10,
          maxHp: 10,
          solid: true,
          destructible: true,
          hitFlash: 0,
          roomId: room.id,
        },
        {
          id: nextPropId++,
          type: 'pot',
          x: (room.tx + room.tw - 1.5) * TILE_SIZE,
          y: (room.ty + room.th - 1.5) * TILE_SIZE,
          w: 22,
          h: 22,
          hp: 10,
          maxHp: 10,
          solid: true,
          destructible: true,
          hitFlash: 0,
          roomId: room.id,
        }
      );
    } else if (room.type === 'treasure') {
      props.push({
        id: nextPropId++,
        type: 'chest',
        x: centerX,
        y: centerY,
        w: 32,
        h: 24,
        hp: 999,
        maxHp: 999,
        solid: true,
        destructible: false,
        hitFlash: 0,
        label: 'OPEN CHEST',
        interactAction: 'open_chest',
        roomId: room.id,
        opened: false,
      });
    } else if (room.type === 'shrine') {
      // V1-A 圣像房: the act's statue on a stone plinth ([E] → ShrineModal).
      props.push({
        id: nextPropId++,
        type: 'shrine_statue',
        x: centerX,
        y: centerY - 12,
        w: 34,
        h: 42,
        hp: 999,
        maxHp: 999,
        solid: true,
        destructible: false,
        hitFlash: 0,
        label: 'SHRINE',
        interactAction: 'open_shrine',
        roomId: room.id,
      });
    } else if (room.type === 'forge') {
      // V1-A 重铸熔炉房: reforging furnace ([E] → ForgeModal).
      props.push({
        id: nextPropId++,
        type: 'forge_anvil',
        x: centerX,
        y: centerY - 8,
        w: 44,
        h: 36,
        hp: 999,
        maxHp: 999,
        solid: true,
        destructible: false,
        hitFlash: 0,
        label: 'REFORGING FURNACE',
        interactAction: 'open_forge',
        roomId: room.id,
      });
    } else if (room.type === 'merchant') {
      // Animated hooded Merchant NPC above wares
      props.push({
        id: nextPropId++,
        type: 'merchant_npc',
        x: centerX,
        y: centerY - 46,
        w: 28,
        h: 26,
        hp: 9999,
        maxHp: 9999,
        solid: true,
        destructible: false,
        hitFlash: 0,
        label: 'CRYPT MERCHANT',
        roomId: room.id,
      });

      const rarePool = weaponPool.filter((w) => unlockedWeapons.includes(w.id) || w.rarity !== 'legendary');
      const shopWeapon = rarePool[randInt(0, rarePool.length - 1)] || WEAPONS[2];
      const priceMult = 1 + Math.floor(floorIndex / 3) * 0.35;

      pickups.push(
        {
          id: nextPickupId++,
          type: 'shop_heal',
          x: centerX - 72,
          y: centerY + 6,
          vx: 0,
          vy: 0,
          value: 3,
          price: Math.round(18 * priceMult),
          bobOffset: 0,
          life: 99999,
        },
        {
          id: nextPickupId++,
          type: 'shop_energy',
          x: centerX,
          y: centerY + 6,
          vx: 0,
          vy: 0,
          value: 120,
          price: Math.round(14 * priceMult),
          bobOffset: 1.5,
          life: 99999,
        },
        {
          id: nextPickupId++,
          type: 'shop_weapon',
          x: centerX + 72,
          y: centerY + 6,
          vx: 0,
          vy: 0,
          value: 1,
          weaponId: shopWeapon.id,
          price: Math.round(
            (shopWeapon.rarity === 'epic' ? 52 : shopWeapon.rarity === 'legendary' ? 75 : 34) * priceMult
          ),
          bobOffset: 3,
          life: 99999,
        }
      );
    } else if (room.type === 'combat' || room.type === 'portal') {
      const pattern = randInt(0, 3);
      if (pattern === 0) {
        // Screenshot 1 iconic layout: corner crate stacks, paired red explosive barrels & clay pots
        const crates = [
          [-4.8, -3.2],
          [4.2, -3.2],
          [5.1, -3.2],
          [5.1, -2.2],
          [-5.1, 2.2],
          [-5.1, 3.2],
          [-4.2, 3.2],
        ];
        for (const [ox, oy] of crates) {
          props.push({
            id: nextPropId++,
            type: 'crate',
            x: centerX + ox * TILE_SIZE,
            y: centerY + oy * TILE_SIZE,
            w: 28,
            h: 28,
            hp: 20,
            maxHp: 20,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          });
        }
        props.push(
          {
            id: nextPropId++,
            type: 'barrel_red',
            x: centerX + 3.1 * TILE_SIZE,
            y: centerY - 3.2 * TILE_SIZE,
            w: 26,
            h: 26,
            hp: 15,
            maxHp: 15,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'barrel_red',
            x: centerX - 3.0 * TILE_SIZE,
            y: centerY + 3.4 * TILE_SIZE,
            w: 26,
            h: 26,
            hp: 15,
            maxHp: 15,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'barrel_red',
            x: centerX - 2.0 * TILE_SIZE,
            y: centerY + 3.4 * TILE_SIZE,
            w: 26,
            h: 26,
            hp: 15,
            maxHp: 15,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'pot',
            x: centerX - 5.2 * TILE_SIZE,
            y: centerY - 1.2 * TILE_SIZE,
            w: 22,
            h: 22,
            hp: 10,
            maxHp: 10,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'pot',
            x: centerX + 5.0 * TILE_SIZE,
            y: centerY + 3.0 * TILE_SIZE,
            w: 22,
            h: 22,
            hp: 10,
            maxHp: 10,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'pot',
            x: centerX + 4.1 * TILE_SIZE,
            y: centerY + 3.4 * TILE_SIZE,
            w: 22,
            h: 22,
            hp: 10,
            maxHp: 10,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          }
        );
      } else if (pattern === 1) {
        props.push(
          {
            id: nextPropId++,
            type: 'pillar',
            x: centerX - 3 * TILE_SIZE,
            y: centerY,
            w: 32,
            h: 32,
            hp: 9999,
            maxHp: 9999,
            solid: true,
            destructible: false,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'pillar',
            x: centerX + 3 * TILE_SIZE,
            y: centerY,
            w: 32,
            h: 32,
            hp: 9999,
            maxHp: 9999,
            solid: true,
            destructible: false,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'barrel_red',
            x: centerX - 3 * TILE_SIZE,
            y: centerY - 1.3 * TILE_SIZE,
            w: 26,
            h: 26,
            hp: 15,
            maxHp: 15,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'barrel_green',
            x: centerX + 3 * TILE_SIZE,
            y: centerY + 1.3 * TILE_SIZE,
            w: 26,
            h: 26,
            hp: 15,
            maxHp: 15,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          }
        );
      } else if (pattern === 2) {
        const crates = [
          [-2.5, -2],
          [-1.5, -2],
          [-2.5, -1],
          [2.5, 2],
          [1.5, 2],
          [2.5, 1],
        ];
        for (const [ox, oy] of crates) {
          props.push({
            id: nextPropId++,
            type: 'crate',
            x: centerX + ox * TILE_SIZE,
            y: centerY + oy * TILE_SIZE,
            w: 28,
            h: 28,
            hp: 20,
            maxHp: 20,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          });
        }
        props.push({
          id: nextPropId++,
          type: 'barrel_red',
          x: centerX + 2.5 * TILE_SIZE,
          y: centerY - 1.8 * TILE_SIZE,
          w: 26,
          h: 26,
          hp: 15,
          maxHp: 15,
          solid: true,
          destructible: true,
          hitFlash: 0,
          roomId: room.id,
        });
      } else {
        props.push(
          {
            id: nextPropId++,
            type: 'crate',
            x: centerX - 1.6 * TILE_SIZE,
            y: centerY - 1.6 * TILE_SIZE,
            w: 28,
            h: 28,
            hp: 20,
            maxHp: 20,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'crate',
            x: centerX + 1.6 * TILE_SIZE,
            y: centerY + 1.6 * TILE_SIZE,
            w: 28,
            h: 28,
            hp: 20,
            maxHp: 20,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'pot',
            x: centerX - 1.6 * TILE_SIZE,
            y: centerY + 1.8 * TILE_SIZE,
            w: 22,
            h: 22,
            hp: 10,
            maxHp: 10,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          },
          {
            id: nextPropId++,
            type: 'barrel_red',
            x: centerX + 1.8 * TILE_SIZE,
            y: centerY - 1.6 * TILE_SIZE,
            w: 26,
            h: 26,
            hp: 15,
            maxHp: 15,
            solid: true,
            destructible: true,
            hitFlash: 0,
            roomId: room.id,
          }
        );
      }
    } else if (room.type === 'boss') {
      // 4 symmetrical carved biome pillars (framed cleanly like README Screenshot 2!)
      const offsets =
        stage.biome === 'frost'
          ? [
              [-3.8, -2.5],
              [3.8, -2.5],
              [-5.2, 2.8],
              [5.2, 2.8],
            ]
          : [
              [-4, -3],
              [4, -3],
              [-4, 3],
              [4, 3],
            ];
      for (const [ox, oy] of offsets) {
        props.push({
          id: nextPropId++,
          type: 'pillar',
          x: centerX + ox * TILE_SIZE,
          y: centerY + oy * TILE_SIZE,
          w: 32,
          h: 32,
          hp: 9999,
          maxHp: 9999,
          solid: true,
          destructible: false,
          hitFlash: 0,
          roomId: room.id,
        });
      }

      const cornerDecor =
        stage.biome === 'frost' ? 'ice_crystal' : stage.biome === 'citadel' ? 'lava_brazier' : 'pot';
      const decorOffsets = [
        [-6, -4.5],
        [6, -4.5],
        [-6, 4.5],
        [6, 4.5],
      ];
      for (const [ox, oy] of decorOffsets) {
        props.push({
          id: nextPropId++,
          type: cornerDecor,
          x: centerX + ox * TILE_SIZE,
          y: centerY + oy * TILE_SIZE,
          w: 24,
          h: 24,
          hp: cornerDecor === 'pot' ? 10 : 9999,
          maxHp: cornerDecor === 'pot' ? 10 : 9999,
          solid: true,
          destructible: cornerDecor === 'pot',
          hitFlash: 0,
          roomId: room.id,
        });
      }
    }
  }

  return {
    width: mapW,
    height: mapH,
    tiles,
    rooms,
    props,
    pickups,
    fragmentPoints,
    spawnX: (startRoom.tx + startRoom.tw / 2) * TILE_SIZE,
    spawnY: (startRoom.ty + startRoom.th / 2) * TILE_SIZE,
    biome,
    ...(opts.themeKey ? { themeKey: opts.themeKey } : {}),
    ...(opts.ambientParticle ? { ambientParticle: opts.ambientParticle } : {}),
    ...(opts.fogTint ? { fogTint: opts.fogTint } : {}),
    stageLabel: stage.label,
    isBossStage: stage.isBossStage,
    bossType: stage.bossType,
    bossName: stage.bossName,
    bossSubtitle: stage.bossSubtitle,
    isHub: false,
  };
}

/** Volume id → biome palette id (campaign act segments). */
export function volumeBiomeId(volume: 'catacombs' | 'frost' | 'citadel'): BiomeId {
  return volume; // BiomeId is intentionally the same union
}

/**
 * E2: campaign act-segment floor — ActFloorConfig-driven (3 segments × 7–9
 * rooms, waves 2–3). Segment 3's farthest room is the act-boss room; the
 * engine spawns the catalog boss there and emits campaign events.
 */
export function generateCampaignFloor(
  act: number,
  segment: 1 | 2 | 3,
  cfg: {
    volume: 'catacombs' | 'frost' | 'citadel';
    title: { zh: string; en: string };
    rooms: number;
    waves: 2 | 3;
    bossKey?: string;
    bossName?: string;
    bossSubtitle?: string;
    /** V1-A: act-bundle event ids (`ACT_BUNDLES[act].events`) for this segment. */
    eventIds?: string[];
    /** V1-A: force the statue standing in this segment's 圣像房. */
    shrineId?: ShrineId;
  },
  actIndex = 1,
): GeneratedFloor {
  const isBossStage = segment === 3 && Boolean(cfg.bossKey);
  // V1-A thickness pass: every act distributes 1 圣像房 + 1 熔炉房 + its
  // act-bundle event rooms (seg1: shrine + ev01 · seg2: forge + ev02 ·
  // seg3: ev03) across its 3 segment floors.
  const events = cfg.eventIds ?? [];
  const eventIds = [events[segment - 1]].filter((x): x is string => Boolean(x));
  const specialRooms = {
    ...(segment === 1 ? { shrine: 1 } : {}),
    ...(segment === 2 ? { forge: 1 } : {}),
    eventRooms: eventIds.length,
    ...(cfg.shrineId ? { shrineId: cfg.shrineId } : {}),
    ...(eventIds.length ? { eventIds } : {}),
  };
  const vol1Theme = act >= 1 && act <= 10 ? getVol1DungeonTheme(act) : undefined;
  return generateDungeonFloor((actIndex - 1) * 3 + (segment - 1), [], {
    roomCount: cfg.rooms,
    biomeId: volumeBiomeId(cfg.volume),
    ...(vol1Theme
      ? {
          paletteOverride: vol1Theme.palette,
          themeKey: vol1Theme.themeKey,
          ambientParticle: vol1Theme.ambientParticle,
          fogTint: vol1Theme.fogTint,
        }
      : {}),
    stageLabel: `ACT${String(act).padStart(2, '0')} · ${segment}/3`,
    isBossStage,
    ...(isBossStage && cfg.bossKey
      ? {
          bossType: cfg.bossKey as GeneratedFloor['bossType'],
          bossName: cfg.bossName ?? cfg.bossKey,
          bossSubtitle: cfg.bossSubtitle ?? '',
        }
      : {}),
    maxWavesOverride: cfg.waves,
    noHiddenRooms: true,
    noFragments: true,
    specialRooms,
  });
}
