/**
 * IRONCRYPT — Vol 1 Per-Act Dungeon Visual Themes (Act 01–10).
 *
 * Every Act in Volume 1 gets its own distinct color palette, seamless floor/wall
 * tileset (`public/assets/tiles/vol1/actXX_tiles.png`), torch glow, and
 * ambient dungeon particle atmosphere.
 */

import type { BiomePalette } from '../types';

export type Vol1AmbientParticle =
  | 'rain'
  | 'dust'
  | 'spores'
  | 'embers'
  | 'holy_motes'
  | 'ash'
  | 'blood_sparks'
  | 'steam_sparks'
  | 'gold_leaf'
  | 'frost_flakes';

export interface Vol1DungeonTheme {
  act: number;
  themeKey: string;
  titleZh: string;
  titleEn: string;
  tilesetPath: string;
  palette: BiomePalette;
  ambientParticle: Vol1AmbientParticle;
  fogTint: string;
}

export const VOL1_DUNGEON_THEMES: Record<number, Vol1DungeonTheme> = {
  1: {
    act: 1,
    themeKey: 'vol1_act01',
    titleZh: '雨夜青石墓廊',
    titleEn: 'Rain-Slick Stone Cemetery',
    tilesetPath: 'assets/tiles/vol1/act01_tiles.png',
    ambientParticle: 'rain',
    fogTint: 'rgba(15, 23, 42, 0.22)',
    palette: {
      id: 'catacombs',
      name: 'Act 01 · Rain Cemetery',
      floorA: '#3b4654',
      floorB: '#323c4a',
      floorC: '#445262',
      floorCrack: '#1d242e',
      wallTop: '#566475',
      wallTrim: '#728399',
      wallFace: '#2b3440',
      wallBorder: '#12161c',
      veinColor: '#4d7c4f',
      torchGlow: 'rgba(96, 165, 250, 0.26)',
      accent: '#38bdf8',
    },
  },
  2: {
    act: 2,
    themeKey: 'vol1_act02',
    titleZh: '古铜铁栅回廊',
    titleEn: 'Bronze Warden Gallery',
    tilesetPath: 'assets/tiles/vol1/act02_tiles.png',
    ambientParticle: 'dust',
    fogTint: 'rgba(28, 22, 16, 0.2)',
    palette: {
      id: 'catacombs',
      name: 'Act 02 · Bronze Gallery',
      floorA: '#3e404a',
      floorB: '#34363f',
      floorC: '#4a4c57',
      floorCrack: '#1e1f26',
      wallTop: '#595b69',
      wallTrim: '#c99762',
      wallFace: '#2d2f38',
      wallBorder: '#13141a',
      veinColor: '#b8864b',
      torchGlow: 'rgba(245, 158, 11, 0.28)',
      accent: '#f59e0b',
    },
  },
  3: {
    act: 3,
    themeKey: 'vol1_act03',
    titleZh: '苍白骸骨万人坑',
    titleEn: 'Pale Bone Ossuary',
    tilesetPath: 'assets/tiles/vol1/act03_tiles.png',
    ambientParticle: 'spores',
    fogTint: 'rgba(16, 36, 30, 0.24)',
    palette: {
      id: 'catacombs',
      name: 'Act 03 · Bone Ossuary',
      floorA: '#6c6b63',
      floorB: '#5c5b54',
      floorC: '#7b7a71',
      floorCrack: '#242d2a',
      wallTop: '#858378',
      wallTrim: '#a6a395',
      wallFace: '#43423c',
      wallBorder: '#181c1a',
      veinColor: '#4ade80',
      torchGlow: 'rgba(74, 222, 128, 0.26)',
      accent: '#4ade80',
    },
  },
  4: {
    act: 4,
    themeKey: 'vol1_act04',
    titleZh: '焦炭余烬废村',
    titleEn: 'Scorched Ember Village',
    tilesetPath: 'assets/tiles/vol1/act04_tiles.png',
    ambientParticle: 'embers',
    fogTint: 'rgba(42, 18, 12, 0.26)',
    palette: {
      id: 'catacombs',
      name: 'Act 04 · Ember Village',
      floorA: '#453229',
      floorB: '#382821',
      floorC: '#523b30',
      floorCrack: '#19100e',
      wallTop: '#5c4136',
      wallTrim: '#8a583f',
      wallFace: '#2e201b',
      wallBorder: '#140c0a',
      veinColor: '#f97316',
      torchGlow: 'rgba(249, 115, 22, 0.34)',
      accent: '#fb923c',
    },
  },
  5: {
    act: 5,
    themeKey: 'vol1_act05',
    titleZh: '白银大理石圣殿',
    titleEn: 'Silver Synod Sanctuary',
    tilesetPath: 'assets/tiles/vol1/act05_tiles.png',
    ambientParticle: 'holy_motes',
    fogTint: 'rgba(30, 36, 52, 0.16)',
    palette: {
      id: 'catacombs',
      name: 'Act 05 · Silver Synod',
      floorA: '#7a7e8a',
      floorB: '#6b6f7b',
      floorC: '#8b909e',
      floorCrack: '#3a3f4d',
      wallTop: '#9ca2b0',
      wallTrim: '#e5b84c',
      wallFace: '#525764',
      wallBorder: '#232732',
      veinColor: '#fde047',
      torchGlow: 'rgba(253, 224, 71, 0.30)',
      accent: '#fde047',
    },
  },
  6: {
    act: 6,
    themeKey: 'vol1_act06',
    titleZh: '血锈铁原古战场',
    titleEn: 'Rust-Iron Battlefield',
    tilesetPath: 'assets/tiles/vol1/act06_tiles.png',
    ambientParticle: 'ash',
    fogTint: 'rgba(36, 20, 18, 0.24)',
    palette: {
      id: 'catacombs',
      name: 'Act 06 · Rust Battlefield',
      floorA: '#543f3a',
      floorB: '#463430',
      floorC: '#634b44',
      floorCrack: '#221513',
      wallTop: '#70534a',
      wallTrim: '#a8643e',
      wallFace: '#3b2b27',
      wallBorder: '#1a1110',
      veinColor: '#c2592e',
      torchGlow: 'rgba(234, 88, 12, 0.28)',
      accent: '#f97316',
    },
  },
  7: {
    act: 7,
    themeKey: 'vol1_act07',
    titleZh: '绯红血渠祭坛',
    titleEn: 'Crimson Blood Altar',
    tilesetPath: 'assets/tiles/vol1/act07_tiles.png',
    ambientParticle: 'blood_sparks',
    fogTint: 'rgba(46, 10, 20, 0.28)',
    palette: {
      id: 'catacombs',
      name: 'Act 07 · Blood Altar',
      floorA: '#4a212b',
      floorB: '#3b1922',
      floorC: '#592834',
      floorCrack: '#1d090e',
      wallTop: '#6b2c39',
      wallTrim: '#b91c1c',
      wallFace: '#33141b',
      wallBorder: '#15060a',
      veinColor: '#f43f5e',
      torchGlow: 'rgba(244, 63, 94, 0.34)',
      accent: '#f43f5e',
    },
  },
  8: {
    act: 8,
    themeKey: 'vol1_act08',
    titleZh: '蒸汽魔能黑铁工坊',
    titleEn: 'Arcane Iron Forgeworks',
    tilesetPath: 'assets/tiles/vol1/act08_tiles.png',
    ambientParticle: 'steam_sparks',
    fogTint: 'rgba(12, 26, 40, 0.24)',
    palette: {
      id: 'catacombs',
      name: 'Act 08 · Iron Forgeworks',
      floorA: '#3d4754',
      floorB: '#313a46',
      floorC: '#495666',
      floorCrack: '#171d24',
      wallTop: '#586678',
      wallTrim: '#38bdf8',
      wallFace: '#28303b',
      wallBorder: '#10141a',
      veinColor: '#38bdf8',
      torchGlow: 'rgba(56, 189, 248, 0.30)',
      accent: '#38bdf8',
    },
  },
  9: {
    act: 9,
    themeKey: 'vol1_act09',
    titleZh: '黑金王陵核心大殿',
    titleEn: 'Royal Obsidian Sanctum',
    tilesetPath: 'assets/tiles/vol1/act09_tiles.png',
    ambientParticle: 'gold_leaf',
    fogTint: 'rgba(18, 16, 26, 0.26)',
    palette: {
      id: 'catacombs',
      name: 'Act 09 · Royal Sanctum',
      floorA: '#2d2b36',
      floorB: '#24222c',
      floorC: '#373542',
      floorCrack: '#100f14',
      wallTop: '#454152',
      wallTrim: '#eab308',
      wallFace: '#201e27',
      wallBorder: '#0b0a0e',
      veinColor: '#facc15',
      torchGlow: 'rgba(250, 204, 21, 0.32)',
      accent: '#facc15',
    },
  },
  10: {
    act: 10,
    themeKey: 'vol1_act10',
    titleZh: '初霜冰裂石墓',
    titleEn: 'First-Frost Shattered Crypt',
    tilesetPath: 'assets/tiles/vol1/act10_tiles.png',
    ambientParticle: 'frost_flakes',
    fogTint: 'rgba(16, 34, 52, 0.26)',
    palette: {
      id: 'catacombs',
      name: 'Act 10 · First Frost',
      floorA: '#3e566e',
      floorB: '#32475c',
      floorC: '#4a6682',
      floorCrack: '#182636',
      wallTop: '#5b7b99',
      wallTrim: '#93c5fd',
      wallFace: '#2b3e52',
      wallBorder: '#101a26',
      veinColor: '#7dd3fc',
      torchGlow: 'rgba(125, 211, 252, 0.32)',
      accent: '#7dd3fc',
    },
  },
};

export function getVol1DungeonTheme(act: number): Vol1DungeonTheme | undefined {
  return VOL1_DUNGEON_THEMES[act];
}
