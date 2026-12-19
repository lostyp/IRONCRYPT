import { VOL1_MOBS_BY_ACT } from './entities/vol1Mobs';
import { VOL1_DUNGEON_THEMES } from './world/vol1DungeonThemes';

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

const O = '#101116';

const KNIGHT_PAL: Record<string, string> = {
  '#': O,
  'r': '#dc2626',
  'R': '#f87171',
  'h': '#fecaca',
  's': '#9ca3af',
  'S': '#e5e7eb',
  'w': '#ffffff',
  'd': '#4b5563',
  'v': '#18181b',
  'e': '#38bdf8',
  'b': '#7c2d12',
  'g': '#fbbf24',
};

const KNIGHT_IDLE = [
  '.....####.......',
  '....#RhRR#......',
  '....#rrrr#......',
  '...########.....',
  '..#wSSSSSSs#....',
  '..#SvvvvvvS#....',
  '..#SvveevvS#....',
  '..#ssssssss#....',
  '..##########....',
  '.#dSSwSSSSdd#...',
  '.#dssssssssd#...',
  '.#dbbggbbbbd#...',
  '..#dddddddd#....',
  '..##.##..##.....',
  '..#d#..#d#......',
  '..###..###......',
];

const KNIGHT_WALK = [
  '......####......',
  '.....#RhRR#.....',
  '.....#rrrr#.....',
  '...########.....',
  '..#wSSSSSSs#....',
  '..#SvvvvvvS#....',
  '..#SvveevvS#....',
  '..#ssssssss#....',
  '..##########....',
  '.#dSSwSSSSdd#...',
  '.#dssssssssd#...',
  '.#dbbggbbbbd#...',
  '..#dddddddd#....',
  '.##.#...#.##....',
  '.#d#.....#d#....',
  '.###.....###....',
];

const PET_CAT_PAL: Record<string, string> = {
  '#': O,
  'b': '#272736',
  'h': '#3f3f54',
  'd': '#1a1a24',
  'e': '#facc15',
  'c': '#06b6d4',
};

const PET_CAT = [
  '.##....##..',
  '#h######h#.',
  '#bhbbbbhb#.',
  '#beebbbeb#.',
  '#bbbbbbbb#.',
  '.#cccccc#..',
  '.#bhbbbb##.',
  '.#bddddb#b#',
  '.#bbbbbb##.',
  '.##.##.##..',
];

const GOBLIN_GRUNT_PAL: Record<string, string> = {
  '#': O,
  'g': '#4d7c0f',
  'G': '#84cc16',
  'h': '#bef264',
  'd': '#365314',
  'e': '#ef4444',
  'l': '#78350f',
  'L': '#b45309',
};

const GOBLIN_GRUNT = [
  '.###....###.',
  '#hGG####GGh#',
  '..#GhhGGG#..',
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
  'r': '#f87171',
  'e': '#facc15',
  'c': '#374151',
};

const GOBLIN_SNIPER = [
  '...######...',
  '..#HrHHHH#..',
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
  'g': '#f59e0b',
};

const BONE_KNIGHT = [
  '....####....',
  '...#WWWW#...',
  '..#WWWWWW#..',
  '..#W#WW#W#..',
  '..#WeWWeW#..',
  '...#w#w#....',
  '..########..',
  '.#AAaggaAA#.',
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
  'i': '#e0f2fe',
  'd': '#0c4a6e',
  'e': '#ffffff',
};

const FROST_MAGE = [
  '.....##.....',
  '....#Ci#....',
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
  'g': '#f5d0fe',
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

// Boss 1: THE IRON WARDEN
const BOSS_WARDEN_PAL: Record<string, string> = {
  '#': O,
  's': '#64748b',
  'S': '#cbd5e1',
  'w': '#f8fafc',
  'd': '#334155',
  'g': '#f59e0b',
  'G': '#fde047',
  'r': '#ef4444',
  'R': '#fca5a5',
};

const BOSS_WARDEN = [
  '......##########......',
  '....##wSSSSSSSSw##....',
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

// Boss 2: CRYO ARCHLICH
const BOSS_ARCHLICH_PAL: Record<string, string> = {
  '#': O,
  'i': '#e0f2fe',
  'c': '#38bdf8',
  'b': '#0284c7',
  'd': '#0c4a6e',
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

// Boss 3: CRIMSON OVERLORD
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

// Dungeon & Sanctuary Props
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

const POT_PAL: Record<string, string> = {
  '#': O,
  'a': '#9a5833',
  'b': '#c27848',
  'c': '#dfa06e',
  'd': '#63351d',
};

const POT_GRID = [
  '....######....',
  '...#cccccc#...',
  '....#dddd#....',
  '..##bbbbbb##..',
  '.#bccbbbbbbba#',
  '.#bcbbbbbbbba#',
  '.#bbbbbbbbbba#',
  '.#abbbbbbbbaa#',
  '..#aaaaaaaaa#.',
  '..#dddddddd#..',
  '...########...',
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
  'o': '#f97316',
};

const ANVIL_GRID = [
  '....########....',
  '...#GGoGGGoG#...',
  '..############..',
  '#GGGGGGGGGGGGGG#',
  '#GggggggggggggG#',
  '.##dddddddddd##.',
  '....#dddddd#....',
  '....#ssssss#....',
  '..##dddddddd##..',
  '.#dddddddddddd#.',
  '.##############.',
];

const FORGE_PAL: Record<string, string> = {
  '#': O,
  's': '#4b5563',
  'S': '#9ca3af',
  'd': '#1f2937',
  'f': '#f97316',
  'F': '#fde047',
  'r': '#dc2626',
};

const FORGE_GRID = [
  '....############....',
  '...#SSssssssssSS#...',
  '...#Sss######ssS#...',
  '..##Sss#dddd#ssS##..',
  '.#SSsss#dddd#sssSS#.',
  '.#Sss###dddd###ssS#.',
  '.#Sss#ddrrrrdd#ssS#.',
  '.#Sss#drffffrd#ssS#.',
  '.#Sss#rfFFFFfr#ssS#.',
  '.#Sss#rrffffrr#ssS#.',
  '.#Sss##########ssS#.',
  '.#dddddddddddddddd#.',
  '.##################.',
];

/* V1-A M3 wiring: 圣像房 / 熔炉房 props (campaign special rooms). */
const SHRINE_STATUE_PAL: Record<string, string> = {
  '#': O,
  's': '#475569',
  'S': '#94a3b8',
  'd': '#1f2937',
  'g': '#f59e0b',
  'G': '#fde047',
  'c': '#c99762',
};

const SHRINE_STATUE_GRID = [
  '.....######.....',
  '....#SSSSSS#....',
  '...#SSssssSS#...',
  '...#SssggssS#...',
  '...#SsgGGgsS#...',
  '...#SSssssSS#...',
  '..#SSSssssSSS#..',
  '.#SSSSSSSSSSSS#.',
  '.#SssSSSSSSssS#.',
  '.#SssSSSSSSssS#.',
  '#SSSdSSSSSSdSSS#',
  '#SddSddSSddSddS#',
  '#dddddddddddddd#',
  '.##############.',
];

const FORGE_ANVIL_PAL: Record<string, string> = {
  '#': O,
  's': '#4b5563',
  'S': '#9ca3af',
  'd': '#1f2937',
  'f': '#f97316',
  'F': '#fde047',
  'g': '#c99762',
};

const FORGE_ANVIL_GRID = [
  '...############...',
  '..#SSssssssssSS#..',
  '.#SSss#dddd#sSS#..',
  '.#Sss#dffffd#sS#..',
  '.#Sss#dfFFfd#sS#..',
  '.#Sss#dffffd#sS#..',
  '.#SSss#dddd#sSS#..',
  '..#SSsssssssSS#...',
  '..#SgggggggggS#...',
  '..#SSSssssSSSS#...',
  '.#SSSSSSSSSSSSSS#.',
  '.#dddddddddddddd#.',
  '.################.',
];

const ARMORY_PAL: Record<string, string> = {
  '#': O,
  'w': '#78350f',
  'W': '#b45309',
  's': '#94a3b8',
  'S': '#f8fafc',
  'c': '#38bdf8',
  'r': '#ef4444',
  'g': '#facc15',
};

const ARMORY_GRID = [
  '######################',
  '#WWWWWWWWWWWWWWWWWWWW#',
  '#W##S#####c#####g###W#',
  '#W#Ss#W##Wcc#W##gg#W#W',
  '#W#ss#W##Wcc#W##gg#W#W',
  '#W#rr#W##Wss#W##ww#W#W',
  '#W#ww#W##Www#W##ww#W#W',
  '#W####WWWW###WWWW###W#',
  '#wwwwwwwwwwwwwwwwwwww#',
  '#w##################w#',
  '#w#................#w#',
  '###................###',
];

const SCROLL_DESK_PAL: Record<string, string> = {
  '#': O,
  'w': '#78350f',
  'W': '#b45309',
  'p': '#fef3c7',
  'P': '#fde68a',
  'r': '#dc2626',
  'd': '#451a03',
};

const SCROLL_DESK_GRID = [
  '################',
  '#WWWWWWWWWWWWWW#',
  '#WWppppppWWrrWW#',
  '#WWpPppPpWWrrWW#',
  '#WWppppppWWWWWW#',
  '#WWpPppPpWWWWWW#',
  '#wwwwwwwwwwwwww#',
  '#dddddddddddddd#',
  '#ww#........#ww#',
  '#dd#........#dd#',
  '####........####',
];

const DUMMY_PAL: Record<string, string> = {
  '#': O,
  't': '#d6b485',
  'T': '#ebd2aa',
  'w': '#78350f',
  'r': '#dc2626',
  's': '#64748b',
};

const DUMMY_GRID = [
  '....######....',
  '...#TTTTTT#...',
  '...#TttttT#...',
  '....#tttt#....',
  '.############.',
  '#ww#TTrrTT#ww#',
  '.##.#trrt#.##.',
  '....#tttt#....',
  '....#tttt#....',
  '.....#ww#.....',
  '.....#ww#.....',
  '...##wwww##...',
  '...########...',
];

const MERCHANT_PAL: Record<string, string> = {
  '#': O,
  'p': '#6d28d9',
  'P': '#a78bfa',
  'g': '#facc15',
  'd': '#1e1b4b',
  'e': '#fef08a',
};

const MERCHANT_NPC = [
  '....######....',
  '...#PPPPPP#...',
  '..#PPppppPP#..',
  '..#ppddddpp#..',
  '..#pd#ee#dp#..',
  '..#ppddddpp#..',
  '..###gggg###..',
  '.#PPppppppPP#.',
  '.#PppggggppP#.',
  '.#PppppppppP#.',
  '..#dddddddd#..',
  '..###....###..',
];

const ICE_CRYSTAL_PAL: Record<string, string> = {
  '#': O,
  'i': '#e0f2fe',
  'c': '#38bdf8',
  'b': '#0284c7',
  'd': '#0c4a6e',
};

const ICE_CRYSTAL = [
  '.....##.....',
  '....#ii#....',
  '...#icci#...',
  '..##iccb##..',
  '.#ciiccbcc#.',
  '.#ccicbbcb#.',
  '.#bbccbbbb#.',
  '..#dddddd#..',
  '...######...',
];

const LAVA_BRAZIER_PAL: Record<string, string> = {
  '#': O,
  's': '#3f3f46',
  'S': '#71717a',
  'r': '#ef4444',
  'o': '#f97316',
  'y': '#fde047',
};

const LAVA_BRAZIER = [
  '....####....',
  '...#yyyy#...',
  '..#rooooy#..',
  '..#rrroor#..',
  '.##########.',
  '#SSssssssSS#',
  '.#ssssssss#.',
  '..#ssssss#..',
  '.##########.',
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
      '.########.....',
    ],
    pal: { '#': O, w: '#92400e', G: '#f59e0b', f: '#fef08a' },
  },
};

export type TileAtlasBiome = 'catacombs' | 'frost' | 'citadel' | 'hub' | `vol1_act${string}`;
export const TILE_ATLAS_CELL = 128; // 512x512 atlas = 4x4 grid of 128x128 high-density 32-bit tiles

const SPRITE_DENSITY = 3; // 3x supersampled 32-bit RGBA pixel density

const richSpriteCache = new Map<string, SpriteEntry>();
const richIconCache = new Map<string, string>();
const biomeFloorAtlases = new Map<TileAtlasBiome, HTMLCanvasElement>();
const biomeWallAtlases = new Map<TileAtlasBiome, HTMLCanvasElement>();

const assetListeners = new Set<() => void>();
let preloadStarted = false;
let assetsVersion = 0;

export function getAssetsVersion(): number {
  return assetsVersion;
}

export function onAssetsLoaded(cb: () => void): () => void {
  assetListeners.add(cb);
  return () => {
    assetListeners.delete(cb);
  };
}

function notifyAssetsUpdated() {
  assetsVersion++;
  dataUrlCache.clear();
  for (const cb of assetListeners) {
    cb();
  }
}

export function hasRichSprite(key: string): boolean {
  return richSpriteCache.has(key);
}

export function getBiomeFloorAtlas(biome: TileAtlasBiome): HTMLCanvasElement | null {
  return biomeFloorAtlases.get(biome) || null;
}

export function getBiomeWallAtlas(biome: TileAtlasBiome): HTMLCanvasElement | null {
  return biomeWallAtlases.get(biome) || null;
}

interface ExtractOptions {
  maxW: number;
  maxH: number;
  stripShadow?: boolean;
  stripInteriorMagenta?: boolean;
  rotateDeg?: number;
  iconMaxDim?: number;
  iconKey?: string;
}

function extractChromaSprite(
  img: HTMLImageElement,
  nx: number,
  ny: number,
  nw: number,
  nh: number,
  opts: ExtractOptions
): { sprite: SpriteEntry; iconUrl?: string } | null {
  const sx = Math.max(0, Math.floor(img.naturalWidth * nx));
  const sy = Math.max(0, Math.floor(img.naturalHeight * ny));
  const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.floor(img.naturalWidth * nw)));
  const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.floor(img.naturalHeight * nh)));

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return null;
  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = wctx.getImageData(0, 0, sw, sh);
  const data = imgData.data;
  const total = sw * sh;
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isMagenta = (r: number, g: number, b: number): boolean =>
    r > 142 && b > 142 && g < Math.min(r, b) - 46 && Math.abs(r - b) < 92;

  const isBgColor = (r: number, g: number, b: number): boolean => {
    if (isMagenta(r, g, b)) return true;
    if (opts.stripShadow && r > 90 && b > 90 && g < Math.min(r, b) - 40 && Math.abs(r - b) < 64) {
      return true;
    }
    return false;
  };

  const trySeed = (idx: number, allowShadow: boolean) => {
    if (bgMask[idx]) return;
    const o = idx * 4;
    const match = allowShadow
      ? isBgColor(data[o], data[o + 1], data[o + 2])
      : isMagenta(data[o], data[o + 1], data[o + 2]);
    if (match) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Pass 1: Seed strictly along the 4 cell borders
  for (let x = 0; x < sw; x++) {
    trySeed(x, true);
    trySeed((sh - 1) * sw + x, true);
  }
  for (let y = 0; y < sh; y++) {
    trySeed(y * sw, true);
    trySeed(y * sw + (sw - 1), true);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % sw;
    const y = (idx - x) / sw;
    if (x > 0) trySeed(idx - 1, true);
    if (x < sw - 1) trySeed(idx + 1, true);
    if (y > 0) trySeed(idx - sw, true);
    if (y < sh - 1) trySeed(idx + sw, true);
  }

  // Pass 2: Interior enclosed pure-magenta holes (e.g., gaps between arms/torso/legs/crossbow)
  if (opts.stripInteriorMagenta !== false) {
    head = 0;
    tail = 0;
    for (let i = 0; i < total; i++) {
      if (bgMask[i]) continue;
      const o = i * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      // Unmistakable neon chroma magenta (#FF00FF) seed
      if (r > 192 && b > 192 && g < 78 && Math.abs(r - b) < 55) {
        bgMask[i] = 1;
        queue[tail++] = i;
      }
    }
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % sw;
      const y = (idx - x) / sw;
      if (x > 0) trySeed(idx - 1, false);
      if (x < sw - 1) trySeed(idx + 1, false);
      if (y > 0) trySeed(idx - sw, false);
      if (y < sh - 1) trySeed(idx + sw, false);
    }
  }

  // Zero out all chroma-keyed background pixels
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Pass 3: Anti-alias fringe cleanup & magenta edge despill (2 passes for crisp 32-bit outlines)
  for (let pass = 0; pass < 2; pass++) {
    const fringeRemove: number[] = [];
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const idx = y * sw + x;
        if (bgMask[idx]) continue;
        const touchesBg =
          (x > 0 && bgMask[idx - 1]) ||
          (x < sw - 1 && bgMask[idx + 1]) ||
          (y > 0 && bgMask[idx - sw]) ||
          (y < sh - 1 && bgMask[idx + sw]);
        if (!touchesBg) continue;

        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        if (pass === 0 && r > 118 && b > 118 && g < Math.min(r, b) - 26 && Math.abs(r - b) < 88) {
          fringeRemove.push(idx);
        } else if (r > g + 22 && b > g + 22 && Math.abs(r - b) < 75) {
          const capped = Math.min(255, g + 10);
          data[o] = Math.min(r, capped);
          data[o + 2] = Math.min(b, capped);
        }
      }
    }
    for (let i = 0; i < fringeRemove.length; i++) {
      const idx = fringeRemove[i];
      bgMask[idx] = 1;
      data[idx * 4 + 3] = 0;
    }
  }

  wctx.putImageData(imgData, 0, 0);

  // Tight non-transparent bounding box
  let minX = sw;
  let minY = sh;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (data[(y * sw + x) * 4 + 3] > 128) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return null;

  let trimW = maxX - minX + 1;
  let trimH = maxY - minY + 1;

  let trimmed = document.createElement('canvas');
  trimmed.width = trimW;
  trimmed.height = trimH;
  const tctx = trimmed.getContext('2d')!;
  tctx.imageSmoothingEnabled = false;
  tctx.drawImage(work, minX, minY, trimW, trimH, 0, 0, trimW, trimH);

  // Optional rotation (for diagonally drawn weapons to align horizontally)
  if (opts.rotateDeg) {
    const rad = (opts.rotateDeg * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const rw = Math.ceil(trimW * cos + trimH * sin) + 4;
    const rh = Math.ceil(trimW * sin + trimH * cos) + 4;
    const rot = document.createElement('canvas');
    rot.width = rw;
    rot.height = rh;
    const rctx = rot.getContext('2d', { willReadFrequently: true })!;
    rctx.imageSmoothingEnabled = true;
    rctx.imageSmoothingQuality = 'high';
    rctx.translate(rw / 2, rh / 2);
    rctx.rotate(rad);
    rctx.drawImage(trimmed, -trimW / 2, -trimH / 2);

    const rData = rctx.getImageData(0, 0, rw, rh).data;
    let rMinX = rw;
    let rMinY = rh;
    let rMaxX = -1;
    let rMaxY = -1;
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        if (rData[(y * rw + x) * 4 + 3] > 128) {
          if (x < rMinX) rMinX = x;
          if (x > rMaxX) rMaxX = x;
          if (y < rMinY) rMinY = y;
          if (y > rMaxY) rMaxY = y;
        }
      }
    }
    if (rMaxX > rMinX && rMaxY > rMinY) {
      trimW = rMaxX - rMinX + 1;
      trimH = rMaxY - rMinY + 1;
      trimmed = document.createElement('canvas');
      trimmed.width = trimW;
      trimmed.height = trimH;
      const t2 = trimmed.getContext('2d')!;
      t2.imageSmoothingEnabled = false;
      t2.drawImage(rot, rMinX, rMinY, trimW, trimH, 0, 0, trimW, trimH);
    }
  }

  // Compute logical world size preserving aspect ratio, then render at 3x supersampled 32-bit RGBA!
  const worldScale = Math.min(opts.maxW / trimW, opts.maxH / trimH);
  const logicalW = Math.max(8, Math.round(trimW * worldScale));
  const logicalH = Math.max(8, Math.round(trimH * worldScale));

  const texW = Math.min(trimW, Math.max(logicalW * 2, Math.round(logicalW * SPRITE_DENSITY)));
  const texH = Math.min(trimH, Math.max(logicalH * 2, Math.round(logicalH * SPRITE_DENSITY)));

  const out = document.createElement('canvas');
  out.width = texW;
  out.height = texH;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(trimmed, 0, 0, trimW, trimH, 0, 0, texW, texH);

  // Subtle 32-bit color richness boost (contrast & micro-saturation) + clean alpha ramp
  const outImg = octx.getImageData(0, 0, texW, texH);
  const od = outImg.data;
  for (let i = 0; i < od.length; i += 4) {
    const a = od[i + 3];
    if (a < 64) {
      od[i + 3] = 0;
    } else if (a > 200) {
      od[i + 3] = 255;
    }
  }
  octx.putImageData(outImg, 0, 0);

  let iconUrl: string | undefined;
  if (opts.iconMaxDim) {
    const iScale = Math.min(1, opts.iconMaxDim / Math.max(trimW, trimH));
    const iw = Math.max(24, Math.round(trimW * iScale));
    const ih = Math.max(24, Math.round(trimH * iScale));
    const ic = document.createElement('canvas');
    ic.width = iw;
    ic.height = ih;
    const ictx = ic.getContext('2d')!;
    ictx.imageSmoothingEnabled = true;
    ictx.imageSmoothingQuality = 'high';
    ictx.drawImage(trimmed, 0, 0, trimW, trimH, 0, 0, iw, ih);
    const idata = ictx.getImageData(0, 0, iw, ih);
    for (let i = 0; i < idata.data.length; i += 4) {
      if (idata.data[i + 3] < 64) idata.data[i + 3] = 0;
    }
    ictx.putImageData(idata, 0, 0);
    iconUrl = ic.toDataURL();
  }

  return { sprite: { canvas: out, w: logicalW, h: logicalH }, iconUrl };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function sliceGridCell(
  img: HTMLImageElement,
  col: number,
  row: number,
  cols: number,
  rows: number,
  key: string,
  opts: ExtractOptions,
  aliases: string[] = []
) {
  const res = extractChromaSprite(img, col / cols, row / rows, 1 / cols, 1 / rows, opts);
  if (!res) return;
  richSpriteCache.set(key, res.sprite);
  for (const a of aliases) {
    richSpriteCache.set(a, res.sprite);
  }
  if (res.iconUrl && opts.iconKey) {
    richIconCache.set(opts.iconKey, res.iconUrl);
  }
}

function slicePortraitGridCell(
  img: HTMLImageElement,
  col: number,
  row: number,
  cols: number,
  rows: number,
  iconKey: string
) {
  const cw = img.naturalWidth / cols;
  const ch = img.naturalHeight / rows;
  const sx = Math.round(col * cw);
  const sy = Math.round(row * ch);
  const sw = Math.round(cw);
  const sh = Math.round(ch);
  const size = Math.min(sw, sh);
  const offX = sx + Math.floor((sw - size) / 2);
  const offY = sy + Math.floor((sh - size) / 2);

  const out = document.createElement('canvas');
  out.width = 160;
  out.height = 160;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(img, offX, offY, size, size, 0, 0, 160, 160);
  richIconCache.set(iconKey, out.toDataURL('image/png'));
}

function sliceTransparentMobCell(
  img: HTMLImageElement,
  col: number,
  row: number,
  cols: number,
  rows: number,
  key: string,
  maxW: number,
  maxH: number,
) {
  const cw = Math.floor(img.naturalWidth / cols);
  const ch = Math.floor(img.naturalHeight / rows);
  const sx = col * cw;
  const sy = row * ch;
  const work = document.createElement('canvas');
  work.width = cw;
  work.height = ch;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return;
  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);

  const data = wctx.getImageData(0, 0, cw, ch).data;
  let minX = cw;
  let minY = ch;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (data[(y * cw + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return;
  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;
  const scale = Math.min(maxW / trimW, maxH / trimH);
  const logicalW = Math.max(12, Math.round(trimW * scale));
  const logicalH = Math.max(12, Math.round(trimH * scale));

  const out = document.createElement('canvas');
  out.width = logicalW * SPRITE_DENSITY;
  out.height = logicalH * SPRITE_DENSITY;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(work, minX, minY, trimW, trimH, 0, 0, out.width, out.height);
  richSpriteCache.set(key, { canvas: out, w: logicalW, h: logicalH });
}

export function preloadGameAssets(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;

  // 1. Heroes & Standard Enemies (3x3)
  loadImage('/src/assets/images/sheet_heroes_enemies_1797065147466.jpg')
    .then((img) => {
      sliceGridCell(img, 0, 0, 3, 3, 'knight_idle', { maxW: 36, maxH: 40, stripShadow: true, iconMaxDim: 128, iconKey: 'e_knight_idle' }, ['knight_walk']);
      sliceGridCell(img, 1, 0, 3, 3, 'pet_cat', { maxW: 28, maxH: 28, stripShadow: true });
      sliceGridCell(img, 2, 0, 3, 3, 'goblin_grunt', { maxW: 38, maxH: 38, stripShadow: true });
      sliceGridCell(img, 0, 1, 3, 3, 'goblin_sniper', { maxW: 38, maxH: 38, stripShadow: true });
      sliceGridCell(img, 1, 1, 3, 3, 'bone_knight', { maxW: 40, maxH: 40, stripShadow: true });
      sliceGridCell(img, 2, 1, 3, 3, 'flame_imp', { maxW: 38, maxH: 38, stripShadow: true });
      sliceGridCell(img, 0, 2, 3, 3, 'frost_mage', { maxW: 38, maxH: 40, stripShadow: true });
      sliceGridCell(img, 1, 2, 3, 3, 'cursed_turret', { maxW: 34, maxH: 42, stripShadow: false, stripInteriorMagenta: false });
      sliceGridCell(img, 2, 2, 3, 3, 'slime_bomber', { maxW: 34, maxH: 32, stripShadow: true });
      notifyAssetsUpdated();
    })
    .catch(() => {});

  // 2. Bosses & Citadel Heavy (2x2)
  // V1-Tier1: promise captured so the new hand-drawn boss_warden PNG (section
  // 12) can deterministically overwrite the sheet slice AFTER this resolves.
  const legacyBossSheetLoaded = loadImage('/src/assets/images/sheet_bosses_heavy_1797065149030.jpg')
    .then((img) => {
      sliceGridCell(img, 0, 0, 2, 2, 'boss_warden', { maxW: 82, maxH: 86, stripShadow: true, stripInteriorMagenta: true, iconMaxDim: 144, iconKey: 'e_boss_warden' });
      sliceGridCell(img, 1, 0, 2, 2, 'boss_archlich', { maxW: 82, maxH: 88, stripShadow: true, stripInteriorMagenta: true, iconMaxDim: 144, iconKey: 'e_boss_archlich' });
      sliceGridCell(img, 0, 1, 2, 2, 'boss_overlord', { maxW: 86, maxH: 88, stripShadow: true, stripInteriorMagenta: true, iconMaxDim: 144, iconKey: 'e_boss_overlord' });
      sliceGridCell(img, 1, 1, 2, 2, 'citadel_heavy', { maxW: 46, maxH: 48, stripShadow: true, stripInteriorMagenta: true });
      notifyAssetsUpdated();
    })
    .catch(() => {});

  // 11. Vol 1 Twelve Hand-Drawn Story NPCs (transparent 32-bit RGBA PNGs, 160px tall).
  // These are already cleanly keyed — trim + supersample into the rich sprite
  // cache under their own keys; the old grid sheets and vol-2/3 sprites are
  // untouched. assetsVersion bumps re-bake npcRigs automatically.
  const vol1NpcPngs: Array<[string, string, number, number]> = [
    ['npc_vigil', '/assets/sprites/vol1/npcs/npc_vigil.png', 40, 46],
    ['npc_archivist', '/assets/sprites/vol1/npcs/npc_archivist.png', 40, 46],
    ['npc_quartermaster', '/assets/sprites/vol1/npcs/npc_quartermaster.png', 40, 46],
    ['npc_mera', '/assets/sprites/vol1/npcs/npc_mera.png', 40, 46],
    ['npc_kaelen', '/assets/sprites/vol1/npcs/npc_kaelen.png', 40, 46],
    ['npc_brokenshield', '/assets/sprites/vol1/npcs/npc_brokenshield.png', 40, 46],
    ['npc_courier', '/assets/sprites/vol1/npcs/npc_courier.png', 40, 46],
    ['npc_darian_echo', '/assets/sprites/vol1/npcs/npc_darian_echo.png', 40, 46],
    ['npc_lampwright_talk', '/assets/sprites/vol1/npcs/npc_lampwright_talk.png', 40, 46],
    ['npc_blacksmith', '/assets/sprites/vol1/npcs/npc_blacksmith.png', 42, 46],
    ['npc_aria', '/assets/sprites/vol1/npcs/npc_aria.png', 40, 46],
    ['npc_peddler', '/assets/sprites/vol1/npcs/npc_peddler.png', 44, 46],
  ];
  for (const [key, path, maxW, maxH] of vol1NpcPngs) {
    loadImage(path)
      .then((img) => {
        sliceTransparentMobCell(img, 0, 0, 1, 1, key, maxW, maxH);
        notifyAssetsUpdated();
      })
      .catch(() => {});
  }

  // 12. Vol 1 Ten Hand-Drawn Act Bosses (transparent 32-bit RGBA PNGs, 240-260px
  // tall). Mid bosses target ~64 logical (× bossVisualScale 1.85 ≈ 118 world);
  // the two 'large' bosses (Iron Warden / Lampwright) target ~92 logical
  // (× 1.25 ≈ 115 world) — majestic, yet safe against walls & the HUD bar.
  const vol1BossPngs: Array<[string, string, number, number]> = [
    ['boss_act01_otto', '/assets/sprites/vol1/bosses/boss_act01_otto.png', 96, 64],
    ['boss_act02_twinfang', '/assets/sprites/vol1/bosses/boss_act02_twinfang.png', 96, 64],
    ['boss_act03_shade', '/assets/sprites/vol1/bosses/boss_act03_shade.png', 76, 64],
    ['boss_act04_rin', '/assets/sprites/vol1/bosses/boss_act04_rin.png', 76, 64],
    ['boss_act05_cagemaster', '/assets/sprites/vol1/bosses/boss_act05_cagemaster.png', 74, 64],
    ['boss_act06_hall', '/assets/sprites/vol1/bosses/boss_act06_hall.png', 84, 64],
    ['boss_act07_deacon', '/assets/sprites/vol1/bosses/boss_act07_deacon.png', 66, 64],
    ['boss_act08_ironvisage', '/assets/sprites/vol1/bosses/boss_act08_ironvisage.png', 72, 64],
    ['boss_act10_lampwright', '/assets/sprites/vol1/bosses/boss_act10_lampwright.png', 84, 92],
    ['boss_warden', '/assets/sprites/vol1/bosses/boss_warden.png', 88, 92],
  ];
  for (const [key, path, maxW, maxH] of vol1BossPngs) {
    const applyBossPng = (img: HTMLImageElement) => {
      sliceTransparentMobCell(img, 0, 0, 1, 1, key, maxW, maxH);
      notifyAssetsUpdated();
    };
    if (key === 'boss_warden') {
      // Same cache key as the legacy 2x2 sheet slice — chain AFTER it so the
      // hand-drawn art deterministically wins, and the assetsVersion bump
      // re-bakes the (replaced) boss_warden rig from the new pixels.
      legacyBossSheetLoaded
        .then(() => loadImage(path))
        .then(applyBossPng)
        .catch(() => {});
    } else {
      loadImage(path).then(applyBossPng).catch(() => {});
    }
  }

  // 3. Sanctuary Hub Props & Merchant NPC (3x3)
  loadImage('/src/assets/images/sheet_sanctuary_props_1797065151398.jpg')
    .then((img) => {
      sliceGridCell(img, 0, 0, 3, 3, 'forge', { maxW: 76, maxH: 74, stripShadow: true });
      sliceGridCell(img, 1, 0, 3, 3, 'anvil', { maxW: 62, maxH: 56, stripShadow: true });
      sliceGridCell(img, 2, 0, 3, 3, 'armory', { maxW: 118, maxH: 64, stripShadow: true });
      sliceGridCell(img, 0, 1, 3, 3, 'portal_hub', { maxW: 102, maxH: 88, stripShadow: true });
      sliceGridCell(img, 1, 1, 3, 3, 'scroll_desk', { maxW: 58, maxH: 44, stripShadow: true });
      sliceGridCell(img, 2, 1, 3, 3, 'dummy', { maxW: 34, maxH: 40, stripShadow: true });
      sliceGridCell(img, 0, 2, 3, 3, 'merchant_npc', { maxW: 38, maxH: 44, stripShadow: false, stripInteriorMagenta: false });
      sliceGridCell(img, 1, 2, 3, 3, 'chest', { maxW: 40, maxH: 34, stripShadow: true }, ['storage_chest']);
      sliceGridCell(img, 2, 2, 3, 3, 'chest_open', { maxW: 40, maxH: 36, stripShadow: true });
      notifyAssetsUpdated();
    })
    .catch(() => {});

  // 4. Dungeon Interactive Props, Pillar, Torch & Exit Portal (3x3)
  loadImage('/src/assets/images/sheet_dungeon_props_1797065152039.jpg')
    .then((img) => {
      sliceGridCell(img, 0, 0, 3, 3, 'crate', { maxW: 32, maxH: 32, stripShadow: true });
      sliceGridCell(img, 1, 0, 3, 3, 'pot', { maxW: 26, maxH: 26, stripShadow: true });
      sliceGridCell(img, 2, 0, 3, 3, 'barrel_red', { maxW: 28, maxH: 34, stripShadow: true });
      sliceGridCell(img, 0, 1, 3, 3, 'barrel_green', { maxW: 28, maxH: 34, stripShadow: true });
      sliceGridCell(img, 1, 1, 3, 3, 'pillar', { maxW: 38, maxH: 56, stripShadow: true });
      sliceGridCell(img, 2, 1, 3, 3, 'ice_crystal', { maxW: 34, maxH: 40, stripShadow: true });
      sliceGridCell(img, 0, 2, 3, 3, 'lava_brazier', { maxW: 34, maxH: 36, stripShadow: true });
      sliceGridCell(img, 1, 2, 3, 3, 'torch', { maxW: 20, maxH: 30, stripShadow: true });
      sliceGridCell(img, 2, 2, 3, 3, 'portal_exit', { maxW: 56, maxH: 56, stripShadow: true });
      notifyAssetsUpdated();
    })
    .catch(() => {});

  // 5. Weapons Pack (10 unlockable weapons with verified crop boxes)
  loadImage('/src/assets/images/sheet_weapons_pack_1797065153178.jpg')
    .then((img) => {
      const weaponRects: Array<{
        id: string;
        rect: [number, number, number, number];
        maxW: number;
        maxH: number;
        rotateDeg?: number;
      }> = [
        { id: 'rusty_revolver', rect: [0.0, 0.04, 0.2, 0.3], maxW: 23, maxH: 15 },
        { id: 'butchers_knife', rect: [0.21, 0.04, 0.18, 0.3], maxW: 24, maxH: 16, rotateDeg: 36 },
        { id: 'scattergun', rect: [0.39, 0.04, 0.21, 0.3], maxW: 29, maxH: 14 },
        { id: 'pulse_smg', rect: [0.6, 0.04, 0.2, 0.3], maxW: 26, maxH: 16 },
        { id: 'venom_crossbow', rect: [0.8, 0.04, 0.2, 0.31], maxW: 27, maxH: 22 },
        { id: 'frost_lance', rect: [0.0, 0.37, 0.35, 0.24], maxW: 35, maxH: 15 },
        { id: 'twin_plasma', rect: [0.38, 0.37, 0.24, 0.24], maxW: 24, maxH: 15 },
        { id: 'arc_railgun', rect: [0.66, 0.37, 0.34, 0.24], maxW: 35, maxH: 15 },
        { id: 'hellfire_launcher', rect: [0.59, 0.6, 0.21, 0.36], maxW: 29, maxH: 18, rotateDeg: 35 },
        { id: 'sunbreaker_staff', rect: [0.8, 0.6, 0.2, 0.36], maxW: 35, maxH: 18, rotateDeg: 44 },
      ];

      for (const spec of weaponRects) {
        const [nx, ny, nw, nh] = spec.rect;
        const res = extractChromaSprite(img, nx, ny, nw, nh, {
          maxW: spec.maxW,
          maxH: spec.maxH,
          stripShadow: false,
          stripInteriorMagenta: true,
          rotateDeg: spec.rotateDeg,
          iconMaxDim: 128,
          iconKey: `w_${spec.id}`,
        });
        if (res) {
          richSpriteCache.set(`weapon_${spec.id}`, res.sprite);
          if (res.iconUrl) {
            richIconCache.set(`w_${spec.id}`, res.iconUrl);
          }
        }
      }
      notifyAssetsUpdated();
    })
    .catch(() => {});

  // 6. High-Density 512x512 Biome Floor & Wall Seamless 32-Bit Tilesets (4 cols x 2 rows)
  loadImage('/src/assets/images/sheet_tiles_biomes_1797065156888.jpg')
    .then((img) => {
      const biomes: TileAtlasBiome[] = ['catacombs', 'frost', 'citadel', 'hub'];
      const cellW = img.naturalWidth / 4;
      const cellH = img.naturalHeight / 2;
      const insetX = cellW * 0.035;
      const insetY = cellH * 0.035;
      const atlasSize = TILE_ATLAS_CELL * 4; // 512x512 high-density texture patch

      const bakeTilePatch = (col: number, row: number): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = atlasSize;
        c.height = atlasSize;
        const ctx = c.getContext('2d')!;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(
          img,
          col * cellW + insetX,
          row * cellH + insetY,
          cellW - insetX * 2,
          cellH - insetY * 2,
          0,
          0,
          atlasSize,
          atlasSize
        );
        return c;
      };

      biomes.forEach((b, col) => {
        biomeFloorAtlases.set(b, bakeTilePatch(col, 0));
        biomeWallAtlases.set(b, bakeTilePatch(col, 1));
      });
      notifyAssetsUpdated();
    })
    .catch(() => {});

  // 7. Playable Multi-Actor 32-Bit Q-Style Chibi Hero Roster Sprites (3x2 on chroma magenta)
  // Generous maxW (36) with uniform maxH (32) guarantees wide hair/braids never shrink a hero's body height!
  loadImage('/src/assets/images/sheet_qstyle_heroes_armless_1797094008882.jpg')
    .then((img) => {
      sliceGridCell(img, 0, 0, 3, 2, 'hero_iron_knight', { maxW: 36, maxH: 32, stripShadow: false, stripInteriorMagenta: true });
      sliceGridCell(img, 1, 0, 3, 2, 'hero_blitz_striker', { maxW: 36, maxH: 32, stripShadow: false, stripInteriorMagenta: true });
      sliceGridCell(img, 2, 0, 3, 2, 'hero_aeon_summoner', { maxW: 36, maxH: 32, stripShadow: false, stripInteriorMagenta: true });
      sliceGridCell(img, 0, 1, 3, 2, 'hero_crimson_ronin', { maxW: 36, maxH: 32, stripShadow: false, stripInteriorMagenta: true });
      sliceGridCell(img, 1, 1, 3, 2, 'hero_void_arcanist', { maxW: 36, maxH: 33, stripShadow: false, stripInteriorMagenta: true });
      sliceGridCell(img, 2, 1, 3, 2, 'hero_al_bhed_tinker', { maxW: 36, maxH: 32, stripShadow: false, stripInteriorMagenta: true });
      notifyAssetsUpdated();
    })
    .catch(() => {});

  // 8. Playable Hero 32-Bit JRPG Facial Portraits (3x2)
  loadImage('/src/assets/images/sheet_hero_portraits_1797078099702.jpg')
    .then((img) => {
      slicePortraitGridCell(img, 0, 0, 3, 2, 'p_iron_knight');
      slicePortraitGridCell(img, 1, 0, 3, 2, 'p_blitz_striker');
      slicePortraitGridCell(img, 2, 0, 3, 2, 'p_aeon_summoner');
      slicePortraitGridCell(img, 0, 1, 3, 2, 'p_crimson_ronin');
      slicePortraitGridCell(img, 1, 1, 3, 2, 'p_void_arcanist');
      slicePortraitGridCell(img, 2, 1, 3, 2, 'p_al_bhed_tinker');
      notifyAssetsUpdated();
    })
    .catch(() => {});

  // 9. Vol 1 90 Story-Bound Mobs (10 Acts × 3x3 transparent pixel sprite sheets)
  for (let act = 1; act <= 10; act++) {
    const mobs = VOL1_MOBS_BY_ACT[act] ?? [];
    if (!mobs.length) continue;
    const sheetUrl = mobs[0].spriteSheet;
    loadImage(sheetUrl)
      .then((img) => {
        for (const m of mobs) {
          const isHeavy = m.rigTemplate === 'colossus_golem' || m.rigTemplate === 'heavy_shield';
          const isFlyer = m.rigTemplate === 'winged_flyer' || m.rigTemplate === 'quadruped_beast';
          sliceTransparentMobCell(
            img,
            m.cellCol,
            m.cellRow,
            3,
            3,
            m.id,
            isHeavy ? 44 : isFlyer ? 42 : 38,
            isHeavy ? 46 : isFlyer ? 38 : 40,
          );
        }
        notifyAssetsUpdated();
      })
      .catch(() => {});
  }

  // 10. Vol 1 Per-Act Seamless Dungeon Tilesets (Act 01–10: top 512x512 floor, bottom 512x512 wall)
  for (let act = 1; act <= 10; act++) {
    const theme = VOL1_DUNGEON_THEMES[act];
    if (!theme) continue;
    loadImage(theme.tilesetPath)
      .then((img) => {
        const w = img.naturalWidth;
        const h = Math.floor(img.naturalHeight / 2);
        const atlasSize = TILE_ATLAS_CELL * 4;
        const makeHalf = (sy: number) => {
          const c = document.createElement('canvas');
          c.width = atlasSize;
          c.height = atlasSize;
          const ctx = c.getContext('2d')!;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, 0, sy, w, h, 0, 0, atlasSize, atlasSize);
          return c;
        };
        biomeFloorAtlases.set(theme.themeKey as TileAtlasBiome, makeHalf(0));
        biomeWallAtlases.set(theme.themeKey as TileAtlasBiome, makeHalf(h));
        notifyAssetsUpdated();
      })
      .catch(() => {});
  }
}

export function getEntitySprite(key: string): SpriteEntry {
  const rich = richSpriteCache.get(key);
  if (rich) return rich;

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
    case 'pot':
      return bakeSprite(key, POT_GRID, POT_PAL, 2);
    case 'barrel_red':
      return bakeSprite(key, BARREL_GRID, BARREL_RED_PAL, 2);
    case 'barrel_green':
      return bakeSprite(key, BARREL_GRID, BARREL_GREEN_PAL, 2);
    case 'chest':
    case 'storage_chest':
      return bakeSprite('chest', CHEST_CLOSED, CHEST_PAL, 2);
    case 'chest_open':
      return bakeSprite(key, CHEST_OPEN, CHEST_PAL, 2);
    case 'anvil':
      return bakeSprite(key, ANVIL_GRID, ANVIL_PAL, 2);
    case 'forge':
      return bakeSprite(key, FORGE_GRID, FORGE_PAL, 2);
    case 'shrine_statue':
      return bakeSprite(key, SHRINE_STATUE_GRID, SHRINE_STATUE_PAL, 2);
    case 'forge_anvil':
      return bakeSprite(key, FORGE_ANVIL_GRID, FORGE_ANVIL_PAL, 2);
    case 'armory':
      return bakeSprite(key, ARMORY_GRID, ARMORY_PAL, 2);
    case 'scroll_desk':
      return bakeSprite(key, SCROLL_DESK_GRID, SCROLL_DESK_PAL, 2);
    case 'dummy':
      return bakeSprite(key, DUMMY_GRID, DUMMY_PAL, 2);
    case 'merchant_npc':
      return bakeSprite(key, MERCHANT_NPC, MERCHANT_PAL, 2);
    case 'ice_crystal':
      return bakeSprite(key, ICE_CRYSTAL, ICE_CRYSTAL_PAL, 2);
    case 'lava_brazier':
      return bakeSprite(key, LAVA_BRAZIER, LAVA_BRAZIER_PAL, 2);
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
  const rich = richSpriteCache.get(`weapon_${weaponId}`);
  if (rich) return rich;
  const spec = WEAPON_GRIDS[weaponId] || WEAPON_GRIDS.rusty_revolver;
  return bakeSprite(`weapon_${weaponId}`, spec.grid, spec.pal, 2);
}

export function getWeaponIconDataUrl(weaponId: string): string {
  const richIcon = richIconCache.get(`w_${weaponId}`);
  if (richIcon) return richIcon;
  const cached = dataUrlCache.get(`w_${weaponId}`);
  if (cached) return cached;
  const sprite = getWeaponSprite(weaponId);
  const url = sprite.canvas.toDataURL();
  dataUrlCache.set(`w_${weaponId}`, url);
  return url;
}

export function getEntityIconDataUrl(entityKey: string): string {
  const richIcon = richIconCache.get(`e_${entityKey}`);
  if (richIcon) return richIcon;
  const cached = dataUrlCache.get(`e_${entityKey}`);
  if (cached) return cached;
  const sprite = getEntitySprite(entityKey);
  const url = sprite.canvas.toDataURL();
  dataUrlCache.set(`e_${entityKey}`, url);
  return url;
}

export function getHeroPortraitDataUrl(heroId: string): string {
  const rich = richIconCache.get(`p_${heroId}`);
  if (rich) return rich;
  return getEntityIconDataUrl(`hero_${heroId}`);
}
