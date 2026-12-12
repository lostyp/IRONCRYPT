import { BIOMES, STAGES, TILE_SIZE, WEAPONS } from './data';
import { BiomePalette, PickupItem, RoomDef, RoomType, TileType, WorldProp } from './types';

export interface GeneratedFloor {
  width: number; // tiles
  height: number; // tiles
  tiles: TileType[][];
  rooms: RoomDef[];
  props: WorldProp[];
  pickups: PickupItem[];
  spawnX: number;
  spawnY: number;
  biome: BiomePalette;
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
  const width = 26;
  const height = 18;
  const tiles = createEmptyGrid(width, height);
  carveRect(tiles, 3, 3, 20, 12, 3); // warm wooden sanctuary floor
  // Small northern stone alcove for dungeon gate
  carveRect(tiles, 11, 2, 4, 2, 1);
  surroundWithWalls(tiles);

  const hubRoom: RoomDef = {
    id: 0,
    gx: 0,
    gy: 0,
    tx: 3,
    ty: 3,
    tw: 20,
    th: 12,
    type: 'start',
    cleared: true,
    discovered: true,
    visited: true,
    active: false,
    wave: 0,
    maxWaves: 0,
    doors: [],
    torches: [
      { x: 4 * TILE_SIZE, y: 3 * TILE_SIZE + 8 },
      { x: 9 * TILE_SIZE, y: 3 * TILE_SIZE + 8 },
      { x: 17 * TILE_SIZE, y: 3 * TILE_SIZE + 8 },
      { x: 22 * TILE_SIZE, y: 3 * TILE_SIZE + 8 },
      { x: 4 * TILE_SIZE, y: 14 * TILE_SIZE },
      { x: 22 * TILE_SIZE, y: 14 * TILE_SIZE },
    ],
    connections: [],
  };

  const props: WorldProp[] = [
    {
      id: nextPropId++,
      type: 'portal_hub',
      x: 13 * TILE_SIZE,
      y: 3 * TILE_SIZE - 4,
      w: 64,
      h: 36,
      hp: 999,
      maxHp: 999,
      solid: false,
      destructible: false,
      hitFlash: 0,
      label: 'ENTER DUNGEON',
      interactAction: 'enter_dungeon',
    },
    {
      id: nextPropId++,
      type: 'anvil',
      x: 7 * TILE_SIZE,
      y: 6 * TILE_SIZE + 12,
      w: 32,
      h: 26,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
      label: 'UPGRADE ANVIL',
      interactAction: 'upgrades',
    },
    {
      id: nextPropId++,
      type: 'armory',
      x: 19 * TILE_SIZE,
      y: 6 * TILE_SIZE + 12,
      w: 36,
      h: 28,
      hp: 999,
      maxHp: 999,
      solid: true,
      destructible: false,
      hitFlash: 0,
      label: 'WEAPON ARMORY',
      interactAction: 'armory',
    },
    // Decorative sanctuary crates & barrels along corners
    {
      id: nextPropId++,
      type: 'crate',
      x: 4.5 * TILE_SIZE,
      y: 12.5 * TILE_SIZE,
      w: 28,
      h: 28,
      hp: 25,
      maxHp: 25,
      solid: true,
      destructible: true,
      hitFlash: 0,
    },
    {
      id: nextPropId++,
      type: 'crate',
      x: 5.5 * TILE_SIZE,
      y: 13.2 * TILE_SIZE,
      w: 28,
      h: 28,
      hp: 25,
      maxHp: 25,
      solid: true,
      destructible: true,
      hitFlash: 0,
    },
    {
      id: nextPropId++,
      type: 'crate',
      x: 21 * TILE_SIZE,
      y: 12.6 * TILE_SIZE,
      w: 28,
      h: 28,
      hp: 25,
      maxHp: 25,
      solid: true,
      destructible: true,
      hitFlash: 0,
    },
  ];

  return {
    width,
    height,
    tiles,
    rooms: [hubRoom],
    props,
    pickups: [],
    spawnX: 13 * TILE_SIZE,
    spawnY: 9.5 * TILE_SIZE,
    biome: BIOMES.catacombs,
    stageLabel: 'SANCTUARY',
    isBossStage: false,
    isHub: true,
  };
}

export function generateDungeonFloor(floorIndex: number, unlockedWeapons: string[]): GeneratedFloor {
  const stage = STAGES[Math.min(floorIndex, STAGES.length - 1)];
  const biome = BIOMES[stage.biome];

  // Grid of rooms (up to 5x5 cell graph)
  const cellSpan = 20; // tile spacing between room centers
  const gridCells = new Map<string, { gx: number; gy: number; id: number; dist: number; connections: number[] }>();

  const key = (gx: number, gy: number) => `${gx},${gy}`;
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  // Seed start room at (2, 2)
  gridCells.set(key(2, 2), { gx: 2, gy: 2, id: 0, dist: 0, connections: [] });
  const cellList = [gridCells.get(key(2, 2))!];

  let attempts = 0;
  while (cellList.length < stage.roomCount && attempts < 200) {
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

  // Assign room types
  // Farthest room -> Boss or Portal
  const sortedByDist = [...cellList].filter((c) => c.id !== 0).sort((a, b) => b.dist - a.dist);
  const endCell = sortedByDist[0];
  const treasureCell = sortedByDist.length > 2 ? sortedByDist[1] : null;
  const merchantCell = sortedByDist.length > 3 ? sortedByDist[2] : null;

  // Normalize grid bounds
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

    const torches = [
      { x: (tx + 1) * TILE_SIZE, y: (ty + 0.5) * TILE_SIZE },
      { x: (tx + tw - 1) * TILE_SIZE, y: (ty + 0.5) * TILE_SIZE },
      { x: (tx + 1) * TILE_SIZE, y: (ty + th - 0.5) * TILE_SIZE },
      { x: (tx + tw - 1) * TILE_SIZE, y: (ty + th - 0.5) * TILE_SIZE },
    ];

    const cleared = type === 'start' || type === 'treasure' || type === 'merchant';
    const maxWaves = type === 'boss' ? 1 : type === 'portal' ? 1 : type === 'combat' ? (floorIndex >= 3 ? 2 : randInt(1, 2)) : 0;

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

  // Mark rooms adjacent to start as discovered on minimap
  const startRoom = rooms[0];
  for (const cid of startRoom.connections) {
    const r = rooms.find((rm) => rm.id === cid);
    if (r) r.discovered = true;
  }

  // Carve corridors & record doors
  const carvedPairs = new Set<string>();
  for (const room of rooms) {
    for (const cid of room.connections) {
      const pairKey = room.id < cid ? `${room.id}-${cid}` : `${cid}-${room.id}`;
      if (carvedPairs.has(pairKey)) continue;
      carvedPairs.add(pairKey);

      const other = rooms.find((r) => r.id === cid)!;
      const rcx = room.tx + Math.floor(room.tw / 2);
      const rcy = room.ty + Math.floor(room.th / 2);
      const ocx = other.tx + Math.floor(other.tw / 2);
      const ocy = other.ty + Math.floor(other.th / 2);

      if (room.gx !== other.gx) {
        // Horizontal corridor
        const left = room.gx < other.gx ? room : other;
        const right = room.gx < other.gx ? other : room;
        const startX = left.tx + left.tw;
        const endX = right.tx;
        const midY = rcy;
        carveRect(tiles, startX - 1, midY - 1, endX - startX + 2, 3, 1);

        left.doors.push({ x: (left.tx + left.tw) * TILE_SIZE, y: (midY + 0.5) * TILE_SIZE, horizontal: false });
        right.doors.push({ x: right.tx * TILE_SIZE, y: (midY + 0.5) * TILE_SIZE, horizontal: false });
      } else {
        // Vertical corridor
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

  // Populate room props & specials
  const weaponPool = WEAPONS.filter((w) => w.id !== 'rusty_revolver');

  for (const room of rooms) {
    const centerX = (room.tx + room.tw / 2) * TILE_SIZE;
    const centerY = (room.ty + room.th / 2) * TILE_SIZE;

    if (room.type === 'treasure') {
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
    } else if (room.type === 'merchant') {
      // Three shop items lined neatly
      const rarePool = weaponPool.filter((w) => unlockedWeapons.includes(w.id) || w.rarity !== 'legendary');
      const shopWeapon = rarePool[randInt(0, rarePool.length - 1)] || WEAPONS[2];
      const priceMult = 1 + Math.floor(floorIndex / 3) * 0.35;

      pickups.push(
        {
          id: nextPickupId++,
          type: 'shop_heal',
          x: centerX - 72,
          y: centerY,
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
          y: centerY,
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
          y: centerY,
          vx: 0,
          vy: 0,
          value: 1,
          weaponId: shopWeapon.id,
          price: Math.round((shopWeapon.rarity === 'epic' ? 52 : shopWeapon.rarity === 'legendary' ? 75 : 34) * priceMult),
          bobOffset: 3,
          life: 99999,
        }
      );
    } else if (room.type === 'combat' || room.type === 'portal') {
      // Tactical cover layouts keeping doorways unobstructed
      const pattern = randInt(0, 3);
      if (pattern === 0) {
        // 4 corner crate clusters + explosive barrel
        const offsets = [
          [-3.2, -2.2],
          [3.2, -2.2],
          [-3.2, 2.2],
          [3.2, 2.2],
        ];
        for (const [ox, oy] of offsets) {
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
          type: Math.random() < 0.65 ? 'barrel_red' : 'barrel_green',
          x: centerX,
          y: centerY - 2 * TILE_SIZE,
          w: 26,
          h: 26,
          hp: 15,
          maxHp: 15,
          solid: true,
          destructible: true,
          hitFlash: 0,
          roomId: room.id,
        });
      } else if (pattern === 1) {
        // Twin stone pillars + crates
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
        // Crate L-blocks mimicking Soul Knight room layout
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
        // Center diamond pillars with outer explosive barrels
        props.push(
          {
            id: nextPropId++,
            type: 'crate',
            x: centerX - 1.5 * TILE_SIZE,
            y: centerY - 1.5 * TILE_SIZE,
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
            x: centerX + 1.5 * TILE_SIZE,
            y: centerY + 1.5 * TILE_SIZE,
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
            type: 'barrel_red',
            x: centerX + 1.8 * TILE_SIZE,
            y: centerY - 1.5 * TILE_SIZE,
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
      // 4 sturdy stone pillars in Boss Arena for tactical cover
      const offsets = [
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
    }
  }

  return {
    width: mapW,
    height: mapH,
    tiles,
    rooms,
    props,
    pickups,
    spawnX: (startRoom.tx + startRoom.tw / 2) * TILE_SIZE,
    spawnY: (startRoom.ty + startRoom.th / 2) * TILE_SIZE,
    biome,
    stageLabel: stage.label,
    isBossStage: stage.isBossStage,
    bossType: stage.bossType,
    bossName: stage.bossName,
    bossSubtitle: stage.bossSubtitle,
    isHub: false,
  };
}
