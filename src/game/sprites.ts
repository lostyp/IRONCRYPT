export interface SpriteEntry {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}

const spriteCache = new Map<string, SpriteEntry>();
const dataUrlCache = new Map<string, string>();

function bakeSprite(key: string, grid: string[], palette: Record<string, string>, pixelScale: number = 2): SpriteEntry {
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const h = grid.length;
  const w = Math.max(...grid.map((r) => r.length));
  const canvas = document.createElement('canvas');
  canvas.width = w * pixelScale;
  canvas.height = h * pixelScale;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * pixelScale, y * pixelScale, pixelScale, pixelScale);
    }
  }

  const entry = { canvas, w: canvas.width, h: canvas.height };
  spriteCache.set(key, entry);
  return entry;
}

// Shared outline and shading helpers
const O = '#101116';

const KNIGHT_PAL: Record<string, string> = {
  '#': O,
  'r': '#dc2626', // red plume
  'R': '#f87171', // plume highlight
  's': '#9ca3af', // steel
  'S': '#e5e7eb', // steel highlight
  'd': '#4b5563', // dark steel
  'v': '#18181b', // visor
  'e': '#38bdf8', // visor glow
  'b': '#7c2d12', // belt
  'g': '#fbbf24', // gold buckle
};

const KNIGHT_IDLE = [
  '.....###........',
  '....#RRR#.......',
  '....#rr#........',
  '...######.......',
  '..#SSSSSS#......',
  '..#SvvvvS#......',
  '..#SvvevS#......',
  '..#ssssss#......',
  '..########......',
  '.#dSSSSSSd#.....',
  '.#dssssssd#.....',
  '.#dbbgbbbd#.....',
  '..#dddddd#......',
  '..##.##.##......',
  '..#d#..#d#......',
  '..###..###......',
];

const KNIGHT_WALK = [
  '......###.......',
  '.....#RRR#......',
  '.....#rr#.......',
  '...######.......',
  '..#SSSSSS#......',
  '..#SvvvvS#......',
  '..#SvvevS#......',
  '..#ssssss#......',
  '..########......',
  '.#dSSSSSSd#.....',
  '.#dssssssd#.....',
  '.#dbbgbbbd#.....',
  '..#dddddd#......',
  '.##.#..#.##.....',
  '.#d#....#d#.....',
  '.###....###.....',
];

const PET_CAT_PAL: Record<string, string> = {
  '#': O,
  'b': '#272736',
  'd': '#1a1a24',
  'e': '#38bdf8',
  'c': '#06b6d4',
};

const PET_CAT = [
  '.##....##..',
  '#b######b#.',
  '#bbbbbbbb#.',
  '#beebbbeb#.',
  '#bbbbbbbb#.',
  '.#cccccc#..',
  '.#bbbbbb##.',
  '.#bddddb#b#',
  '.#bbbbbb##.',
  '.##.##.##..',
];

const GOBLIN_GRUNT_PAL: Record<string, string> = {
  '#': O,
  'g': '#4d7c0f',
  'G': '#84cc16',
  'd': '#365314',
  'e': '#ef4444',
  'l': '#78350f',
  'L': '#b45309',
};

const GOBLIN_GRUNT = [
  '..##....##..',
  '.#GG####GG#.',
  '..#GGGGGG#..',
  '..#GeGGeG#..',
  '..#gggggg#..',
  '...######...',
  '..#LLLLLL#..',
  '.#gLllllLg#.',
  '.#gLllllLg#.',
  '..#llllll#..',
  '..##.##.##..',
  '..#d#..#d#..',
];

const GOBLIN_SNIPER_PAL: Record<string, string> = {
  '#': O,
  'g': '#65a30d',
  'G': '#a3e635',
  'h': '#7f1d1d',
  'H': '#dc2626',
  'e': '#facc15',
  'c': '#374151',
};

const GOBLIN_SNIPER = [
  '...######...',
  '..#HHHHHH#..',
  '.#hhhhhhhh#.',
  '..#GGGGGG#..',
  '..#GeGGeG#..',
  '..#gggggg#..',
  '..########..',
  '.#cchhhhcc#.',
  '.#cccccccc#.',
  '..#cccccc#..',
  '..##....##..',
  '..##....##..',
];

const BONE_KNIGHT_PAL: Record<string, string> = {
  '#': O,
  'w': '#e5e7eb',
  'W': '#ffffff',
  's': '#9ca3af',
  'e': '#ef4444',
  'a': '#334155',
  'A': '#64748b',
};

const BONE_KNIGHT = [
  '....####....',
  '...#WWWW#...',
  '..#WWWWWW#..',
  '..#W#WW#W#..',
  '..#WeWWeW#..',
  '...#w#w#....',
  '..########..',
  '.#AAaaaaAA#.',
  '.#AassssaA#.',
  '.#AaaaaaaA#.',
  '..#aaaaaa#..',
  '..##.##.##..',
  '..#s#..#s#..',
];

const FLAME_IMP_PAL: Record<string, string> = {
  '#': O,
  'f': '#f97316',
  'F': '#fde047',
  'r': '#dc2626',
  'd': '#7f1d1d',
  'e': '#ffffff',
};

const FLAME_IMP = [
  '.##......##.',
  '#r#..##..#r#',
  '.##.#FF#.##.',
  '..#rffffr#..',
  '..#rerrer#..',
  '..#rrrrrr#..',
  '.#drrrrrrd#.',
  '.#drrFFrrd#.',
  '..#dddddd#..',
  '..#d#..#d#..',
  '..##....##..',
];

const FROST_MAGE_PAL: Record<string, string> = {
  '#': O,
  'c': '#0284c7',
  'C': '#38bdf8',
  'i': '#bae6fd',
  'd': '#0c4a6e',
  'e': '#ffffff',
};

const FROST_MAGE = [
  '.....##.....',
  '....#CC#....',
  '...#CCCC#...',
  '..#cccccc#..',
  '.##########.',
  '..#ddedde#..',
  '..#dddddd#..',
  '.#CCccccCC#.',
  '.#CciiiicC#.',
  '.#CccccccC#.',
  '..#cccccc#..',
  '..#d#..#d#..',
];

const TURRET_PAL: Record<string, string> = {
  '#': O,
  'p': '#7e22ce',
  'P': '#c084fc',
  'g': '#f0abfc',
  's': '#475569',
  'S': '#94a3b8',
};

const CURSED_TURRET = [
  '.....##.....',
  '....#PP#....',
  '...#PggP#...',
  '..#PPggPP#..',
  '..#ppPPpp#..',
  '...#pppp#...',
  '..########..',
  '.#SSssssSS#.',
  '.#SssssssS#.',
  '.#ssssssss#.',
  '############',
];

const SLIME_PAL: Record<string, string> = {
  '#': O,
  'g': '#16a34a',
  'G': '#4ade80',
  'h': '#bbf7d0',
  'e': '#fef08a',
  'r': '#ef4444',
};

const SLIME_BOMBER = [
  '....####....',
  '...#GGGG#...',
  '..#GhhGGG#..',
  '.#GGGGGGGG#.',
  '.#G#eGG#eG#.',
  '#GGggGGggGG#',
  '#gggrrrgggg#',
  '#gggggggggg#',
  '.##########.',
];

const HEAVY_PAL: Record<string, string> = {
  '#': O,
  'a': '#3f3f46',
  'A': '#71717a',
  'r': '#ef4444',
  'd': '#27272a',
  'g': '#f59e0b',
};

const CITADEL_HEAVY = [
  '...########...',
  '..#AAAAAAAA#..',
  '.#AAaaaaaaAA#.',
  '.#Aa#rrrr#aA#.',
  '.#AaaaaaaaaA#.',
  '##############',
  '#AAaggggggaAA#',
  '#AAaaaaaaaaAA#',
  '#ddaaaaaaaaadd',
  '.#dddddddddd#.',
  '.#ddd#..#ddd#.',
  '.####....####.',
];

// Boss 1: THE IRON WARDEN (22x22)
const BOSS_WARDEN_PAL: Record<string, string> = {
  '#': O,
  's': '#64748b',
  'S': '#cbd5e1',
  'd': '#334155',
  'g': '#f59e0b',
  'G': '#fde047',
  'r': '#ef4444',
  'R': '#fca5a5',
};

const BOSS_WARDEN = [
  '......##########......',
  '....##SSSSSSSSSS##....',
  '...#SSssssssssssSS#...',
  '..#SSs##########sSS#..',
  '..#Sss#ddRRRRdd#ssS#..',
  '..#Sss#dRrrrrRd#ssS#..',
  '..#Sss##########ssS#..',
  '.##ddddggggggggdddd##.',
  '#SSddddGGGGGGGGddddSS#',
  '#SssdddGGGGGGGGdddssS#',
  '#SssddddggggggddddssS#',
  '#Sss#ssssssssssss#ssS#',
  '#Sss#ssSssssssSss#ssS#',
  '#ddd#ssSrrRRrrSss#ddd#',
  '#ddd#ssssssssssss#ddd#',
  '.###ddddddddddddd###..',
  '...#dddddddddddddd#...',
  '...#dddd#....#dddd#...',
  '...#ssss#....#ssss#...',
  '..##ssss#....#ssss##..',
  '..#######....#######..',
];

// Boss 2: CRYO ARCHLICH (22x22)
const BOSS_ARCHLICH_PAL: Record<string, string> = {
  '#': O,
  'i': '#e0f2fe',
  'c': '#38bdf8',
  'b': '#0284c7',
  'd': '#0c4a6e',
  'p': '#6366f1',
  'w': '#f8fafc',
};

const BOSS_ARCHLICH = [
  '....#.....##.....#....',
  '...#i#...#ii#...#i#...',
  '...#c#..#icci#..#c#...',
  '....#c##cccccc##c#....',
  '....#bbbbbbbbbbbb#....',
  '...#bwwwwwwwwwwwwb#...',
  '...#ww##wwwwww##ww#...',
  '...#w#ci#wwww#ci#w#...',
  '...#ww##wwwwww##ww#...',
  '....#wwww#ww#wwww#....',
  '....##w#w#ww#w#w##....',
  '...#dd##########dd#...',
  '..#ddbbbbccccbbbbdd#..',
  '.#ddbbcciiiiiiccbbdd#.',
  '.#ddbbccciiiicccbbdd#.',
  '..#ddbbbbccccbbbbdd#..',
  '..#ddddbbbbbbbbdddd#..',
  '...#dd#ddbbbbdd#dd#...',
  '....##.#ddbbdd#.##....',
  '.......#d#..#d#.......',
  '.......##....##.......',
];

// Boss 3: CRIMSON OVERLORD (22x22)
const BOSS_OVERLORD_PAL: Record<string, string> = {
  '#': O,
  'r': '#dc2626',
  'R': '#f87171',
  'd': '#450a0a',
  'k': '#1f161a',
  'g': '#fbbf24',
  'f': '#fde047',
  'o': '#f97316',
};

const BOSS_OVERLORD = [
  '.##................##.',
  '#RR#..............#RR#',
  '#rr#....######....#rr#',
  '.#rr#..#dddddd#..#rr#.',
  '..#rr##dRRRRRRd##rr#..',
  '...#dddRrrrrrrRddd#...',
  '...#ddr#ffrrff#rdd#...',
  '...#ddr#forrof#rdd#...',
  '...#dddrrrrrrrrddd#...',
  '....#dd#g#gg#g#dd#....',
  '..###kkkkkkkkkkkk###..',
  '.#RRkkddggggggddkkRR#.',
  '#rrkkkddgffffgddkkkrr#',
  '#rrkkkddgoooogddkkkrr#',
  '#ddkkkddddddddddkkkdd#',
  '.##kkkddrrrrrrddkkk##.',
  '..#kkkddddddddddkkk#..',
  '..#ddd##dddddd##ddd#..',
  '..#dd#..#dddd#..#dd#..',
  '..###...##..##...###..',
  '........##..##........',
];

// World props
const CRATE_PAL: Record<string, string> = {
  '#': O,
  'a': '#92623a',
  'b': '#b8824f',
  'c': '#d4a36a',
  'd': '#6b4226',
};

const CRATE_GRID = [
  '################',
  '#cccccccccccccc#',
  '#cbbbbbbbbbbbbc#',
  '#cb#dddddddd#bc#',
  '#cb#daaaaaad#bc#',
  '#cb#da#bb#ad#bc#',
  '#cb#dabbbbad#bc#',
  '#cb#daaaaaad#bc#',
  '#cb#dddddddd#bc#',
  '#cb#daaaaaad#bc#',
  '#cb#dabbbbad#bc#',
  '#cb#dddddddd#bc#',
  '#cbbbbbbbbbbbbc#',
  '#dddddddddddddd#',
  '#aaaaaaaaaaaaaa#',
  '################',
];

const BARREL_RED_PAL: Record<string, string> = {
  '#': O,
  'r': '#b91c1c',
  'R': '#ef4444',
  'h': '#fca5a5',
  'm': '#475569',
  'M': '#94a3b8',
  'y': '#facc15',
};

const BARREL_GRID = [
  '....########....',
  '..##MMMMMMMM##..',
  '.#MmmmmmmmmmmM#.',
  '.#RrrrrrrrrrrR#.',
  '.#RhRRRRRRRRrR#.',
  '.#MMmmmmmmmmMM#.',
  '.#RhRRyyyyRRrR#.',
  '.#RhRRyRRyRRrR#.',
  '.#RhRRyyyyRRrR#.',
  '.#MMmmmmmmmmMM#.',
  '.#RhRRRRRRRRrR#.',
  '.#RrrrrrrrrrrR#.',
  '..#mmmmmmmmmm#..',
  '...##########...',
];

const BARREL_GREEN_PAL: Record<string, string> = {
  '#': O,
  'r': '#15803d',
  'R': '#22c55e',
  'h': '#86efac',
  'm': '#334155',
  'M': '#64748b',
  'y': '#bef264',
};

const CHEST_PAL: Record<string, string> = {
  '#': O,
  'w': '#78350f',
  'W': '#b45309',
  'g': '#f59e0b',
  'G': '#fde047',
  'd': '#451a03',
};

const CHEST_CLOSED = [
  '..############..',
  '.#GGGGGGGGGGGG#.',
  '#GWWWWWWWWWWWWG#',
  '#GwwwwwwwwwwwwG#',
  '#GGGGGG##GGGGGG#',
  '#Gwwww#GG#wwwwG#',
  '#Gwwww#gg#wwwwG#',
  '#GwwwwwwwwwwwwG#',
  '#GddddddddddddG#',
  '.##############.',
];

const CHEST_OPEN = [
  '..############..',
  '.#dddddddddddd#.',
  '#dGGGGGGGGGGGGd#',
  '#G############G#',
  '#G#dddddddddd#G#',
  '#G#dGGGGGGGGd#G#',
  '#GwwwwwwwwwwwwG#',
  '#GwwwwwwwwwwwwG#',
  '#GddddddddddddG#',
  '.##############.',
];

const ANVIL_PAL: Record<string, string> = {
  '#': O,
  's': '#64748b',
  'S': '#cbd5e1',
  'd': '#334155',
  'g': '#f59e0b',
  'G': '#fde047',
};

const ANVIL_GRID = [
  '....########....',
  '...#GGGGGGGG#...',
  '..############..',
  '#SSSSSSSSSSSSSS#',
  '#SssssssssssssS#',
  '.##dddddddddd##.',
  '....#dddddd#....',
  '....#ssssss#....',
  '..##dddddddd##..',
  '.#dddddddddddd#.',
  '.##############.',
];

const ARMORY_PAL: Record<string, string> = {
  '#': O,
  'w': '#78350f',
  'W': '#b45309',
  's': '#94a3b8',
  'S': '#f8fafc',
  'c': '#38bdf8',
  'r': '#ef4444',
};

const ARMORY_GRID = [
  '################',
  '#WWWWWWWWWWWWWW#',
  '#W##S######c##W#',
  '#W#Ss#W##W#cc#W#',
  '#W#ss#W##W#cc#W#',
  '#W#rr#W##W#ss#W#',
  '#W####WWWW####W#',
  '#wwwwwwwwwwwwww#',
  '#w############w#',
  '#w#..........#w#',
  '###..........###',
];

const HEART_GRID = [
  '.###..###.',
  '#RRR##RRR#',
  '#RhRRRRRR#',
  '#RRRRRRRR#',
  '.#RRRRRR#.',
  '..#RRRR#..',
  '...#RR#...',
  '....##....',
];

const COIN_GRID = [
  '..####..',
  '.#GGGG#.',
  '#GhggGG#',
  '#GgGGgG#',
  '#GgggGG#',
  '.#GGGG#.',
  '..####..',
];

const GEM_GRID = [
  '...##...',
  '..#CC#..',
  '.#ChCC#.',
  '#CccccC#',
  '.#bbbb#.',
  '..#bb#..',
  '...##...',
];

const ENERGY_GRID = [
  '...##...',
  '..#BB#..',
  '.#BhBB#.',
  '#BbbbbB#',
  '.#BbbB#.',
  '..#BB#..',
  '...##...',
];

// Weapon sprites (14x7 pixel matrices facing right)
const WEAPON_GRIDS: Record<string, { grid: string[]; pal: Record<string, string> }> = {
  rusty_revolver: {
    grid: [
      '....########..',
      '...#SSsssssS#.',
      '..#ss#######..',
      '..#ww#........',
      '.#ww#.........',
      '.###..........',
    ],
    pal: { '#': O, s: '#64748b', S: '#cbd5e1', w: '#92400e' },
  },
  butchers_knife: {
    grid: [
      '.....########.',
      '....#SSSSSSSS#',
      '....#SssssssS#',
      '.####Sss#sssS#',
      '#www#SSSSSSSS#',
      '.#############',
    ],
    pal: { '#': O, s: '#94a3b8', S: '#f8fafc', w: '#7c2d12' },
  },
  scattergun: {
    grid: [
      '....##########',
      '..##SSsssssss#',
      '.#ww#ww######.',
      '#www###.......',
      '.###..........',
    ],
    pal: { '#': O, s: '#475569', S: '#94a3b8', w: '#b45309' },
  },
  pulse_smg: {
    grid: [
      '...#########..',
      '.##GGgggggG##.',
      '#gg##gg#gg###.',
      '.###.#g#......',
      '.....###......',
    ],
    pal: { '#': O, g: '#ca8a04', G: '#facc15' },
  },
  venom_crossbow: {
    grid: [
      '.......##.....',
      '......#GG#....',
      '..#####gg####.',
      '.#www#GGGGGG#.',
      '..#####gg####.',
      '......#GG#....',
      '.......##.....',
    ],
    pal: { '#': O, w: '#78350f', g: '#16a34a', G: '#4ade80' },
  },
  frost_lance: {
    grid: [
      '........####..',
      '.########ii##.',
      '#bbcccccciiii#',
      '.########ii##.',
      '........####..',
    ],
    pal: { '#': O, b: '#0369a1', c: '#38bdf8', i: '#e0f2fe' },
  },
  twin_plasma: {
    grid: [
      '...#########..',
      '..#CCccccccC#.',
      '.#dd#CCCCCC##.',
      '.#dd#dd###....',
      '..###.........',
    ],
    pal: { '#': O, c: '#0891b2', C: '#22d3ee', d: '#334155' },
  },
  arc_railgun: {
    grid: [
      '..############',
      '.#SS#BBBBBBBB#',
      '#ddS#bb####bb#',
      '.#SS#BBBBBBBB#',
      '..############',
    ],
    pal: { '#': O, S: '#cbd5e1', d: '#334155', B: '#60a5fa', b: '#1d4ed8' },
  },
  hellfire_launcher: {
    grid: [
      '.############.',
      '#RRrrrrrrrrOO#',
      '#rr#dddddd#oo#',
      '#RRrrrrrrrrOO#',
      '.###dddd#####.',
      '...###........',
    ],
    pal: { '#': O, r: '#991b1b', R: '#ef4444', O: '#f97316', o: '#fde047', d: '#3f3f46' },
  },
  sunbreaker_staff: {
    grid: [
      '.........####.',
      '........#GffG#',
      '.########GffG#',
      '#wwwwwwww#GG#.',
      '.########.... ',
    ],
    pal: { '#': O, w: '#92400e', G: '#f59e0b', f: '#fef08a' },
  },
};

export function getEntitySprite(key: string): SpriteEntry {
  switch (key) {
    case 'knight_idle':
      return bakeSprite(key, KNIGHT_IDLE, KNIGHT_PAL, 2);
    case 'knight_walk':
      return bakeSprite(key, KNIGHT_WALK, KNIGHT_PAL, 2);
    case 'pet_cat':
      return bakeSprite(key, PET_CAT, PET_CAT_PAL, 2);
    case 'goblin_grunt':
      return bakeSprite(key, GOBLIN_GRUNT, GOBLIN_GRUNT_PAL, 2);
    case 'goblin_sniper':
      return bakeSprite(key, GOBLIN_SNIPER, GOBLIN_SNIPER_PAL, 2);
    case 'bone_knight':
      return bakeSprite(key, BONE_KNIGHT, BONE_KNIGHT_PAL, 2);
    case 'flame_imp':
      return bakeSprite(key, FLAME_IMP, FLAME_IMP_PAL, 2);
    case 'frost_mage':
      return bakeSprite(key, FROST_MAGE, FROST_MAGE_PAL, 2);
    case 'cursed_turret':
      return bakeSprite(key, CURSED_TURRET, TURRET_PAL, 2);
    case 'slime_bomber':
      return bakeSprite(key, SLIME_BOMBER, SLIME_PAL, 2);
    case 'citadel_heavy':
      return bakeSprite(key, CITADEL_HEAVY, HEAVY_PAL, 2);
    case 'boss_warden':
      return bakeSprite(key, BOSS_WARDEN, BOSS_WARDEN_PAL, 3);
    case 'boss_archlich':
      return bakeSprite(key, BOSS_ARCHLICH, BOSS_ARCHLICH_PAL, 3);
    case 'boss_overlord':
      return bakeSprite(key, BOSS_OVERLORD, BOSS_OVERLORD_PAL, 3);
    case 'crate':
      return bakeSprite(key, CRATE_GRID, CRATE_PAL, 2);
    case 'barrel_red':
      return bakeSprite(key, BARREL_GRID, BARREL_RED_PAL, 2);
    case 'barrel_green':
      return bakeSprite(key, BARREL_GRID, BARREL_GREEN_PAL, 2);
    case 'chest':
      return bakeSprite(key, CHEST_CLOSED, CHEST_PAL, 2);
    case 'chest_open':
      return bakeSprite(key, CHEST_OPEN, CHEST_PAL, 2);
    case 'anvil':
      return bakeSprite(key, ANVIL_GRID, ANVIL_PAL, 2);
    case 'armory':
      return bakeSprite(key, ARMORY_GRID, ARMORY_PAL, 2);
    case 'heart':
      return bakeSprite(key, HEART_GRID, { '#': O, R: '#ef4444', h: '#fca5a5' }, 2);
    case 'coin':
      return bakeSprite(key, COIN_GRID, { '#': O, G: '#facc15', g: '#ca8a04', h: '#fef9c3' }, 2);
    case 'gem':
      return bakeSprite(key, GEM_GRID, { '#': O, C: '#38bdf8', c: '#0ea5e9', b: '#0369a1', h: '#e0f2fe' }, 2);
    case 'energy':
      return bakeSprite(key, ENERGY_GRID, { '#': O, B: '#60a5fa', b: '#2563eb', h: '#dbeafe' }, 2);
    default:
      return bakeSprite('knight_idle', KNIGHT_IDLE, KNIGHT_PAL, 2);
  }
}

export function getWeaponSprite(weaponId: string): SpriteEntry {
  const spec = WEAPON_GRIDS[weaponId] || WEAPON_GRIDS.rusty_revolver;
  return bakeSprite(`weapon_${weaponId}`, spec.grid, spec.pal, 2);
}

export function getWeaponIconDataUrl(weaponId: string): string {
  const cached = dataUrlCache.get(weaponId);
  if (cached) return cached;
  const sprite = getWeaponSprite(weaponId);
  const url = sprite.canvas.toDataURL();
  dataUrlCache.set(weaponId, url);
  return url;
}
