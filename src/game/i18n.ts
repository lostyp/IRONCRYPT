import { useEffect, useState } from 'react';
import { BiomeId, HeroDef, HeroId, UpgradeDef, UpgradeId, WeaponDef } from './types';

export type LanguageCode = 'en' | 'zh' | 'ja' | 'ko' | 'es';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  short: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'zh', label: '简体中文', short: '中文' },
  { code: 'ja', label: '日本語', short: '日本語' },
  { code: 'ko', label: '한국어', short: '한국어' },
  { code: 'es', label: 'Español', short: 'ES' },
];

const LANG_STORAGE_KEY = 'ironcrypt_lang_v1';

function detectInitialLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'zh' || saved === 'ja' || saved === 'ko' || saved === 'es') {
      return saved;
    }
    const nav = (navigator.language || '').toLowerCase();
    if (nav.startsWith('zh')) return 'zh';
    if (nav.startsWith('ja')) return 'ja';
    if (nav.startsWith('ko')) return 'ko';
    if (nav.startsWith('es')) return 'es';
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

let currentLanguage: LanguageCode = detectInitialLanguage();
const listeners = new Set<() => void>();

export function getLanguage(): LanguageCode {
  return currentLanguage;
}

export function setLanguage(lang: LanguageCode): void {
  if (currentLanguage === lang) return;
  currentLanguage = lang;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  }
  listeners.forEach((fn) => fn());
}

export function cycleLanguage(): LanguageCode {
  const idx = LANGUAGES.findIndex((l) => l.code === currentLanguage);
  const next = LANGUAGES[(idx + 1) % LANGUAGES.length].code;
  setLanguage(next);
  return next;
}

export function subscribeLanguage(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

if (typeof document !== 'undefined') {
  document.documentElement.lang = currentLanguage === 'zh' ? 'zh-CN' : currentLanguage;
}

// ==================== CORE UI STRINGS ====================

const UI_STRINGS = {
  en: {
    'title.subtitle': '32-Bit Pixel Roguelite Dungeon Shooter · Choose Your Guardian',
    'title.bestFloor': 'BEST FLOOR {floor}',
    'title.soulGems': '{gems} SOUL GEMS',
    'title.heroesCount': 'HEROES {count}/{total}',
    'title.weaponsCount': 'WEAPONS {count}/{total}',
    'title.skillPrefix': 'Skill [SPACE] — {name}:',
    'title.traitPrefix': 'Trait ({name}):',
    'title.startRunAs': 'Start Run as {hero}',
    'title.sanctuaryHub': 'Sanctuary Hub',
    'title.controls': 'WASD Move · Mouse Shoot · Space Special Skill · Q Swap · Tab Auto-Aim · M Map · E Interact · Esc Pause',
    'title.controlsPad': 'Stick Move · RT Shoot · (B) Skill · (Select) Aim · (Start) Pause · (A) Interact · (Y) Bag',

    'save.title': 'SAVE BACKUP',
    'save.export': 'Export Save',
    'save.import': 'Import Save',
    'save.okCopied': 'Copied to clipboard · backup file downloaded',
    'save.okExported': 'Backup file downloaded',
    'save.okImported': 'Save imported and applied',
    'save.errInvalid': 'Import failed: not a valid save JSON',
    'save.errSchema': 'Import failed: incompatible save version',
    /* M5-B: settings (independent volume sliders / screen shake / fullscreen) */
    'settings.title': 'SETTINGS',
    'settings.bgmVolume': 'BGM VOL',
    'settings.sfxVolume': 'SFX VOL',
    'settings.shake': 'SHAKE ON',
    'settings.shakeOff': 'SHAKE OFF',
    'settings.fullscreen': 'FULLSCREEN',
    'settings.window': 'WINDOW',

    'stat.hp': 'HP',
    'stat.shd': 'SHD',
    'stat.en': 'EN',
    'stat.spd': 'SPD',
    'stat.dmg': 'DMG',
    'stat.crt': 'CRT',
    'stat.spr': 'SPR',
    'stat.gems': 'GEMS',

    'hud.hpLabel': 'HP: {hp}/{maxHp}',
    'hud.switchHeroHint': '{name} ({title}) — Click to switch hero',
    'hud.aimAuto': 'AIM: AUTO [TAB]',
    'hud.aimManual': 'AIM: MANUAL [TAB]',
    'hud.toggleAimTitle': 'Toggle Auto-Aim Assist (Tab)',
    'hud.enraged': 'ENRAGED',
    'hud.bossEncounter': 'BOSS ENCOUNTER',
    /* V1-Boss-And-Build-Polish: 卷一 Boss 击杀高潮横幅 + 背包配装汇总/安全分解 */
    'hud.bossDefeated': 'BOSS DEFEATED',
    'bag.bonusTitle': 'EQUIPPED BUILD BONUSES',
    'bag.bonusEmpty': 'No equipped gear bonuses yet',
    'bag.salvageDuplicates': 'Salvage duplicates (×{n} → +{gems} gems)',
    'bag.salvageDuplicatesTip': 'Only unequipped duplicates · one copy always kept',
    'hud.soulGems': 'Soul Gems',
    'hud.totalSoulGems': 'Total Soul Gems',
    'hud.dungeonGold': 'Dungeon Gold Coins',
    'hud.sanctuaryHub': 'Sanctuary Hub',
    'hud.day': 'Day {day}',
    'hud.interactKey': 'Interact [E]',
    'hud.menuKey': 'Menu [ESC]',
    'hud.mapKey': 'Map [M]',
    'hud.floorLabel': 'FLOOR: {floor}',
    'hud.openMapTitle': 'Open Interactive Floor Map (M)',
    'hud.mapHint': '[M] MAP',
    'hud.active': 'ACTIVE',
    'hud.space': 'SPACE',
    'hud.skillTitle': '{skill} — Press SPACE',
    'hud.weaponTitle': '{name} ({cost} Energy) — Press {slot} or Q',
    'hud.musicOn': 'Music On — Click to mute',
    'hud.musicOff': 'Music Off — Click to enable',
    'hud.sfxOn': 'SFX On — Click to mute',
    'hud.sfxOff': 'SFX Off — Click to unmute',
    'hud.pauseTitle': 'Pause (Esc)',
    'hud.langTitle': 'Switch Language',
    'hud.btnHeroes': 'Heroes',
    'hud.btnUpgrades': 'Upgrades',
    'hud.btnArmory': 'Armory',
    'hud.btnChronicle': 'Chronicle',
    'hud.btnCryptGate': 'Crypt Gate',

    'status.SAFE': 'SAFE',
    'status.DANGER': 'DANGER',
    'status.BOSS': 'BOSS',

    'modal.close': 'Close',
    'modal.closeMap': 'Close [M]',
    /* V1-Mystery-Board: vol-1 investigation board / main-quest guide / act briefing */
    'codex.mystery.title': 'VOL 1 · INVESTIGATION BOARD',
    'codex.mystery.chains': 'CROSS-ACT STORY CHAINS',
    'codex.mystery.keyItems': 'KEY EVIDENCE',
    'codex.mystery.discovered': 'CONNECTED',
    'codex.mystery.undiscovered': 'UNDISCOVERED',
    'codex.mystery.acts': 'Acts',
    'codex.mystery.keyFound': 'RECOVERED',
    'codex.mystery.keyMissing': 'MISSING',
    'hud.vol1Guide': 'VOL 1 QUEST',
    'campaign.vol1Guide': 'VOL 1 MAIN QUEST',
    'map.actBriefing': 'ACT BRIEFING',
    'map.actBestiary': 'Bestiary',
    'modal.upgrades.title': 'UPGRADE ANVIL',
    'modal.upgrades.subtitle': 'Permanent character enhancements that persist across all runs',
    'modal.upgrades.maxed': 'MAXED',
    'modal.upgrades.cost': '{cost} GEMS',
    'modal.armory.title': 'WEAPON ARMORY',
    'modal.armory.subtitle': 'Unlock weapons with Soul Gems or Boss kills, and equip your starting firearm',
    'modal.armory.bossPrefix': 'Boss: {boss}',
    'modal.armory.equipped': 'EQUIPPED',
    'modal.armory.equipStarter': 'EQUIP STARTER',
    'modal.armory.unlock': 'UNLOCK · {cost} GEMS',
    'modal.chronicle.title': 'RUN CHRONICLE & BESTIARY',
    'modal.chronicle.subtitle': 'Lifetime dungeon records, boss bounties, and biome progression',
    'modal.chronicle.bestFloor': 'BEST FLOOR',
    'modal.chronicle.totalRuns': 'TOTAL RUNS',
    'modal.chronicle.foesSlain': 'FOES SLAIN',
    'modal.chronicle.armory': 'ARMORY',
    'modal.chronicle.guardians': 'CRYPT GUARDIANS',
    'modal.chronicle.defeated': 'DEFEATED',
    'modal.chronicle.undiscovered': 'UNDISCOVERED',
    'modal.cryptGate.title': 'RUNIC CRYPT GATE',
    'modal.cryptGate.subtitle': 'Begin a classic run from Floor 1-1 or warp directly to an unlocked biome',
    'modal.cryptGate.floors': 'FLOORS {range}',
    'modal.cryptGate.boss': 'Boss: {boss}',
    'modal.cryptGate.stipend': 'Includes +{coins}G starting stipend',
    'modal.cryptGate.classic': 'Full classic roguelite descent',
    'modal.cryptGate.enter': 'Enter {floor}',
    'modal.cryptGate.locked': 'LOCKED · {hint}',
    'modal.heroes.title': 'GUARDIAN ROSTER',
    'modal.heroes.subtitle': 'Select your playable actor — each brings unique appearance, traits & special skill',
    'modal.heroes.active': 'Active Guardian',
    'modal.heroes.select': 'Select {hero}',

    'pause.title': 'PAUSED',
    'perk.title': 'CHOOSE AN UPGRADE',
    'perk.hint': 'Pick one — arrows / click, Enter to confirm',
    'perk.bossRefill': 'Boss bounty: +1 Shield',
    'pause.autoAim': 'AUTO AIM',
    'pause.manual': 'MANUAL',
    'pause.bgmOn': 'BGM ON',
    'pause.bgmOff': 'BGM OFF',
    'pause.sfxOn': 'SFX ON',
    'pause.sfxOff': 'SFX OFF',
    'pause.language': 'LANGUAGE',
    'pause.resume': 'Resume',
    'pause.restart': 'Restart Run',
    'pause.sanctuaryHub': 'Sanctuary Hub',
    'pause.titleScreen': 'Title Screen',
    'pause.controls': 'WASD Move · Mouse Shoot · Space Skill · Tab Aim · M Map',
    'pause.controlsPad': 'Stick Move · RT Shoot · (B) Skill · (Select) Aim',

    'map.header': 'FLOOR {floor} · {biome}',
    'map.stats': 'Rooms Cleared: {cleared}/{total} · Foes Slain: {kills}',
    'map.legend.current': 'Your Room',
    'map.legend.start': 'Entrance',
    'map.legend.treasure': 'Treasure Chest',
    'map.legend.merchant': 'Merchant Shop',
    'map.legend.portal': 'Exit Portal',
    'map.legend.boss': 'Boss Arena',
    'map.legend.event': 'Event Room',
    'map.legend.shrine': 'Shrine Statue',
    'map.legend.forge': 'Reforging Furnace',
    'map.legend.elite': 'Elite Wave Room',

    'summary.victory': 'CRYPT CONQUERED',
    'summary.defeat': 'FALLEN IN BATTLE',
    'summary.victoryDesc': 'The Crimson Overlord has fallen. The Iron Crypt is yours.',
    'summary.defeatDesc': 'Defeated on Floor {floor}. Spend Soul Gems in the Sanctuary to grow stronger.',
    'summary.floorReached': 'Floor Reached',
    'summary.enemiesDefeated': 'Enemies Defeated',
    'summary.bossesSlain': 'Bosses Slain',
    'summary.runDuration': 'Run Duration',
    'summary.gemsCollected': 'Soul Gems Collected',
    'summary.completionBonus': 'Completion Bonus',
    'summary.totalGemsKept': 'Total Soul Gems Kept',
    'summary.permanentUnlocks': 'PERMANENT UNLOCKS',
    'summary.weapons': 'Weapons: {list}',
    'summary.shortcuts': 'Shortcuts: {list}',
    'summary.playAgain': 'Play Again',
    'summary.sanctuaryUpgrades': 'Sanctuary Upgrades',

    'banner.hubTitle': 'SANCTUARY HUB',
    'banner.fragmentFound': 'ARCHIVE FRAGMENT RECOVERED',
    'banner.hubSubtitle': 'Forge upgrades, test weapons, or enter the Crypt Gate',
    'banner.floorTitle': 'FLOOR {floor}',
    'banner.bossConquered': 'BOSS CONQUERED',
    'banner.unlockedItem': 'Unlocked {item}',
    'banner.shortcutItem': 'Shortcut: {biome}',

    'prompt.buy': 'BUY {name}',
    'prompt.equip': 'EQUIP {name}',
    'prompt.buyHeal': 'BUY HEALTH POTION (+{val} HP)',
    'prompt.buyEnergy': 'BUY ENERGY CRYSTAL (+{val} EN)',

    'buff.offense': '{trait} · +{pct}% DMG',
    'buff.defense': 'Aegis Shield · {max} Max',
    'buff.hasteActive': 'Haste Blitz Active!',
    'buff.fortune': 'Fortune · +{pct}% Drops',

    'rarity.common': 'Common',
    'rarity.rare': 'Rare',
    'rarity.epic': 'Epic',
    'rarity.legendary': 'Legendary',

    'kind.bullet': 'Ballistic',
    'kind.spread': 'Scatter',
    'kind.laser': 'Laser',
    'kind.rocket': 'Explosive',
    'kind.melee': 'Melee',
    'kind.homing': 'Homing',
    'kind.cryo': 'Cryo',
    'kind.poison': 'Venom',

    'prop.CRYPT GATE': 'CRYPT GATE',
    'prop.UPGRADE ANVIL': 'UPGRADE ANVIL',
    'prop.WEAPON ARMORY': 'WEAPON ARMORY',
    'prop.CHRONICLE': 'CHRONICLE',
    'prop.TEST DUMMY': 'TEST DUMMY',
    'prop.BOSS CHEST': 'BOSS CHEST',
    'prop.DESCEND PORTAL': 'DESCEND PORTAL',
    'prop.CLAIM VICTORY': 'CLAIM VICTORY',
    'prop.TREASURE CHEST': 'TREASURE CHEST',
    'prop.MYSTIC MERCHANT': 'MYSTIC MERCHANT',
  },

  zh: {
    'title.subtitle': '32位像素地牢肉鸽射击 · 选择你的守护者',
    'title.bestFloor': '最高层数 {floor}',
    'title.soulGems': '{gems} 灵魂宝石',
    'title.heroesCount': '英雄 {count}/{total}',
    'title.weaponsCount': '武器 {count}/{total}',
    'title.skillPrefix': '技能 [SPACE] — {name}：',
    'title.traitPrefix': '特性（{name}）：',
    'title.startRunAs': '以 {hero} 出征地牢',
    'title.sanctuaryHub': '圣殿大厅',
    'title.controls': 'WASD 移动 · 鼠标射击 · 空格 专属技能 · Q 切换武器 · Tab 自动瞄准 · M 地图 · E 交互 · Esc 暂停',
    'title.controlsPad': '左摇杆 移动 · RT 射击 · (B) 技能 · (Select) 瞄准 · (Start) 暂停 · (A) 交互 · (Y) 背包',

    'save.title': '存档备份',
    'save.export': '导出存档',
    'save.import': '导入存档',
    'save.okCopied': '已复制到剪贴板，备份文件已下载',
    'save.okExported': '备份文件已下载',
    'save.okImported': '存档已导入并生效',
    'save.errInvalid': '导入失败：不是有效的存档 JSON',
    'save.errSchema': '导入失败：存档版本不兼容',
    /* M5-B: 设置区（独立音量滑条 / 屏幕震动 / 全屏） */
    'settings.title': '设置',
    'settings.bgmVolume': '音乐音量',
    'settings.sfxVolume': '音效音量',
    'settings.shake': '震动 开',
    'settings.shakeOff': '震动 关',
    'settings.fullscreen': '全屏',
    'settings.window': '窗口',

    'stat.hp': '生命',
    'stat.shd': '护盾',
    'stat.en': '能量',
    'stat.spd': '移速',
    'stat.dmg': '伤害',
    'stat.crt': '暴击',
    'stat.spr': '散射',
    'stat.gems': '宝石',

    'hud.hpLabel': '生命: {hp}/{maxHp}',
    'hud.switchHeroHint': '{name}（{title}）— 点击切换英雄',
    'hud.aimAuto': '瞄准: 自动 [TAB]',
    'hud.aimManual': '瞄准: 手动 [TAB]',
    'hud.toggleAimTitle': '切换自动瞄准辅助 (Tab)',
    'hud.enraged': '狂暴',
    'hud.bossEncounter': '首领遭遇',
    /* V1-Boss-And-Build-Polish: 卷一 Boss 击杀高潮横幅 + 背包配装汇总/安全分解 */
    'hud.bossDefeated': 'BOSS 已被击败',
    'bag.bonusTitle': '当前配装总加成',
    'bag.bonusEmpty': '暂无已穿戴装备加成',
    'bag.salvageDuplicates': '分解多余重复（×{n} → +{gems} 魂晶）',
    'bag.salvageDuplicatesTip': '只分解未穿戴的重复件 · 每种至少保留一件',
    'hud.soulGems': '灵魂宝石',
    'hud.totalSoulGems': '灵魂宝石总数',
    'hud.dungeonGold': '地牢金币',
    'hud.sanctuaryHub': '圣殿大厅',
    'hud.day': '第 {day} 天',
    'hud.interactKey': '交互 [E]',
    'hud.menuKey': '菜单 [ESC]',
    'hud.mapKey': '地图 [M]',
    'hud.floorLabel': '层数: {floor}',
    'hud.openMapTitle': '打开地牢楼层地图 (M)',
    'hud.mapHint': '[M] 地图',
    'hud.active': '激活中',
    'hud.space': '空格',
    'hud.skillTitle': '{skill} — 按 空格 释放',
    'hud.weaponTitle': '{name}（消耗 {cost} 能量）— 按 {slot} 或 Q 切换',
    'hud.musicOn': '音乐开启 — 点击静音',
    'hud.musicOff': '音乐已静音 — 点击开启',
    'hud.sfxOn': '音效开启 — 点击静音',
    'hud.sfxOff': '音效已静音 — 点击开启',
    'hud.pauseTitle': '暂停 (Esc)',
    'hud.langTitle': '切换语言',
    'hud.btnHeroes': '英雄',
    'hud.btnUpgrades': '强化',
    'hud.btnArmory': '军械库',
    'hud.btnChronicle': '编年史',
    'hud.btnCryptGate': '地牢传送门',

    'status.SAFE': '安全',
    'status.DANGER': '战斗',
    'status.BOSS': '首领',

    'modal.close': '关闭',
    'modal.closeMap': '关闭 [M]',
    /* V1-Mystery-Board: 卷一调查线索板 / 主线指引 / 本幕简报 */
    'codex.mystery.title': '第一卷 · 调查线索板',
    'codex.mystery.chains': '跨幕故事链',
    'codex.mystery.keyItems': '主线关键证物',
    'codex.mystery.discovered': '已连通',
    'codex.mystery.undiscovered': '未发现',
    'codex.mystery.acts': '关联幕',
    'codex.mystery.keyFound': '已寻获',
    'codex.mystery.keyMissing': '未寻获',
    'hud.vol1Guide': '第一卷主线',
    'campaign.vol1Guide': '第一卷主线指引',
    'map.actBriefing': '本幕简报',
    'map.actBestiary': '图鉴',
    'modal.upgrades.title': '锻造升级铁砧',
    'modal.upgrades.subtitle': '消耗灵魂宝石进行永久属性强化，跨局生效',
    'modal.upgrades.maxed': '已满级',
    'modal.upgrades.cost': '{cost} 宝石',
    'modal.armory.title': '圣殿军械库',
    'modal.armory.subtitle': '消耗灵魂宝石或击败首领解锁武器，并装配初始配枪',
    'modal.armory.bossPrefix': '首领解锁：{boss}',
    'modal.armory.equipped': '已装备',
    'modal.armory.equipStarter': '设为初始武器',
    'modal.armory.unlock': '解锁 · {cost} 宝石',
    'modal.chronicle.title': '远征编年史与图鉴',
    'modal.chronicle.subtitle': '历次探险战绩、首领悬赏与区域进度',
    'modal.chronicle.bestFloor': '最高层数',
    'modal.chronicle.totalRuns': '出征次数',
    'modal.chronicle.foesSlain': '击杀敌人',
    'modal.chronicle.armory': '武器图鉴',
    'modal.chronicle.guardians': '地牢守卫首领',
    'modal.chronicle.defeated': '已击败',
    'modal.chronicle.undiscovered': '未遭遇',
    'modal.cryptGate.title': '符文地牢传送门',
    'modal.cryptGate.subtitle': '从 1-1 开始经典挑战，或直接传送到已解锁区域',
    'modal.cryptGate.floors': '层数 {range}',
    'modal.cryptGate.boss': '首领：{boss}',
    'modal.cryptGate.stipend': '附带 +{coins}G 初始军费',
    'modal.cryptGate.classic': '完整经典肉鸽地牢征程',
    'modal.cryptGate.enter': '进入 {floor}',
    'modal.cryptGate.locked': '未解锁 · {hint}',
    'modal.heroes.title': '守护者名录',
    'modal.heroes.subtitle': '选择你的出战角色 — 每位英雄拥有独特外观、特性与专属技能',
    'modal.heroes.active': '当前出战',
    'modal.heroes.select': '选择 {hero}',

    'pause.title': '已暂停',
    'perk.title': '选择一项强化',
    'perk.hint': '三选一 —— 方向键/点击选择，Enter 确认',
    'perk.bossRefill': 'Boss 赏赐：护盾 +1',
    'pause.autoAim': '自动瞄准',
    'pause.manual': '手动瞄准',
    'pause.bgmOn': '音乐 开',
    'pause.bgmOff': '音乐 关',
    'pause.sfxOn': '音效 开',
    'pause.sfxOff': '音效 关',
    'pause.language': '语言设置',
    'pause.resume': '继续游戏',
    'pause.restart': '重新开始',
    'pause.sanctuaryHub': '返回圣殿大厅',
    'pause.titleScreen': '返回主界面',
    'pause.controls': 'WASD 移动 · 鼠标射击 · 空格 技能 · Tab 瞄准 · M 地图',
    'pause.controlsPad': '左摇杆 移动 · RT 射击 · (B) 技能 · (Select) 瞄准',

    'map.header': '层数 {floor} · {biome}',
    'map.stats': '已清理房间：{cleared}/{total} · 击杀：{kills}',
    'map.legend.current': '当前位置',
    'map.legend.start': '入口',
    'map.legend.treasure': '宝箱房',
    'map.legend.merchant': '神秘商店',
    'map.legend.portal': '传送出口',
    'map.legend.boss': '首领房间',
    'map.legend.event': '事件房',
    'map.legend.shrine': '圣像房',
    'map.legend.forge': '熔炉房',
    'map.legend.elite': '精英房',

    'summary.victory': '征服铁墓地牢',
    'summary.defeat': '战死沙场',
    'summary.victoryDesc': '绯红霸主已陨落，铁墓地牢归你主宰！',
    'summary.defeatDesc': '倒在了第 {floor} 层。前往圣殿大厅消耗灵魂宝石变得更强吧。',
    'summary.floorReached': '抵达层数',
    'summary.enemiesDefeated': '击败敌人',
    'summary.bossesSlain': '击杀首领',
    'summary.runDuration': '本局耗时',
    'summary.gemsCollected': '收集灵魂宝石',
    'summary.completionBonus': '通关奖励',
    'summary.totalGemsKept': '保留灵魂宝石总计',
    'summary.permanentUnlocks': '永久解锁奖励',
    'summary.weapons': '解锁武器：{list}',
    'summary.shortcuts': '解锁捷径：{list}',
    'summary.playAgain': '再来一局',
    'summary.sanctuaryUpgrades': '前往圣殿升级',

    'banner.hubTitle': '圣殿大厅',
    'banner.fragmentFound': '档案碎片已收集',
    'banner.hubSubtitle': '强化装备、测试武器，或踏入符文传送门',
    'banner.floorTitle': '第 {floor} 层',
    'banner.bossConquered': '首领已击败',
    'banner.unlockedItem': '已解锁 {item}',
    'banner.shortcutItem': '捷径：{biome}',

    'prompt.buy': '购买 {name}',
    'prompt.equip': '装备 {name}',
    'prompt.buyHeal': '购买生命药水 (+{val} 生命)',
    'prompt.buyEnergy': '购买能量水晶 (+{val} 能量)',

    'buff.offense': '{trait} · +{pct}% 伤害',
    'buff.defense': '圣盾护甲 · 上限 {max}',
    'buff.hasteActive': '疾风加速生效中！',
    'buff.fortune': '寻宝幸运 · +{pct}% 掉落',

    'rarity.common': '普通',
    'rarity.rare': '稀有',
    'rarity.epic': '史诗',
    'rarity.legendary': '传说',

    'kind.bullet': '实弹',
    'kind.spread': '霰弹',
    'kind.laser': '激光',
    'kind.rocket': '爆破',
    'kind.melee': '近战',
    'kind.homing': '追踪',
    'kind.cryo': '冰霜',
    'kind.poison': '剧毒',

    'prop.CRYPT GATE': '地牢传送门',
    'prop.UPGRADE ANVIL': '升级铁砧',
    'prop.WEAPON ARMORY': '武器军械库',
    'prop.CHRONICLE': '编年史书桌',
    'prop.TEST DUMMY': '试枪木桩',
    'prop.BOSS CHEST': '首领宝箱',
    'prop.DESCEND PORTAL': '前往下一层',
    'prop.CLAIM VICTORY': '领取胜利荣耀',
    'prop.TREASURE CHEST': '地牢宝箱',
    'prop.MYSTIC MERCHANT': '神秘商人',
  },

  ja: {
    'title.subtitle': '32ビット・ピクセルローグライトシューター · 守護者を選べ',
    'title.bestFloor': '最高階層 {floor}',
    'title.soulGems': 'ソウルジェム {gems}',
    'title.heroesCount': '英雄 {count}/{total}',
    'title.weaponsCount': '武器 {count}/{total}',
    'title.skillPrefix': 'スキル [SPACE] — {name}:',
    'title.traitPrefix': '特性（{name}）:',
    'title.startRunAs': '{hero} で出撃',
    'title.sanctuaryHub': '聖域ハブ',
    'title.controls': 'WASD 移動 · マウス 射撃 · Space 固有スキル · Q 武器切替 · Tab 自動照準 · M マップ · E 調べる · Esc 一時停止',
    'title.controlsPad': 'スティック 移動 · RT 射撃 · (B) スキル · (Select) 照準 · (Start) 一時停止 · (A) 調べる · (Y) バッグ',

    'save.title': 'セーブバックアップ',
    'save.export': 'セーブ書き出し',
    'save.import': 'セーブ読み込み',
    'save.okCopied': 'クリップボードにコピーし、バックアップをダウンロードしました',
    'save.okExported': 'バックアップファイルをダウンロードしました',
    'save.okImported': 'セーブを読み込み、反映しました',
    'save.errInvalid': '読み込み失敗：有効なセーブ JSON ではありません',
    'save.errSchema': '読み込み失敗：セーブ互換バージョンではありません',
    /* M5-B: 設定（独立音量スライダー / 画面振動 / 全画面） */
    'settings.title': '設定',
    'settings.bgmVolume': 'BGM 音量',
    'settings.sfxVolume': 'SE 音量',
    'settings.shake': '振動 オン',
    'settings.shakeOff': '振動 オフ',
    'settings.fullscreen': '全画面',
    'settings.window': 'ウィンドウ',

    'stat.hp': 'HP',
    'stat.shd': '盾',
    'stat.en': 'EN',
    'stat.spd': '速度',
    'stat.dmg': '攻撃',
    'stat.crt': '会心',
    'stat.spr': '拡散',
    'stat.gems': 'ジェム',

    'hud.hpLabel': 'HP: {hp}/{maxHp}',
    'hud.switchHeroHint': '{name}（{title}）— クリックで英雄切替',
    'hud.aimAuto': '照準: 自動 [TAB]',
    'hud.aimManual': '照準: 手動 [TAB]',
    'hud.toggleAimTitle': '自動照準アシスト切替 (Tab)',
    'hud.enraged': '激昂',
    'hud.bossEncounter': 'ボス出現',
    /* V1-Boss-And-Build-Polish: 卷一 Boss 击杀高潮横幅 + 背包配装汇总/安全分解 */
    'hud.bossDefeated': 'ボス撃破',
    'bag.bonusTitle': '装備合計ボーナス',
    'bag.bonusEmpty': '装備ボーナスはまだありません',
    'bag.salvageDuplicates': '重複装備を分解（×{n} → +{gems} ジェム）',
    'bag.salvageDuplicatesTip': '未装備の重複のみ分解 · 必ず1つは保持',
    'hud.soulGems': 'ソウルジェム',
    'hud.totalSoulGems': '所持ソウルジェム',
    'hud.dungeonGold': 'ダンジョンゴールド',
    'hud.sanctuaryHub': '聖域ハブ',
    'hud.day': '{day}日目',
    'hud.interactKey': '調べる [E]',
    'hud.menuKey': 'メニュー [ESC]',
    'hud.mapKey': 'マップ [M]',
    'hud.floorLabel': '階層: {floor}',
    'hud.openMapTitle': 'フロアマップを開く (M)',
    'hud.mapHint': '[M] マップ',
    'hud.active': '発動中',
    'hud.space': 'SPACE',
    'hud.skillTitle': '{skill} — SPACEキーで発動',
    'hud.weaponTitle': '{name}（消費EN {cost}）— {slot} または Q で切替',
    'hud.musicOn': 'BGM オン — クリックでミュート',
    'hud.musicOff': 'BGM オフ — クリックで再生',
    'hud.sfxOn': '効果音 オン — クリックでミュート',
    'hud.sfxOff': '効果音 オフ — クリックで再生',
    'hud.pauseTitle': '一時停止 (Esc)',
    'hud.langTitle': '言語切替',
    'hud.btnHeroes': '英雄',
    'hud.btnUpgrades': '強化',
    'hud.btnArmory': '武器庫',
    'hud.btnChronicle': '年代記',
    'hud.btnCryptGate': '地下墓所へ',

    'status.SAFE': '安全',
    'status.DANGER': '危険',
    'status.BOSS': 'ボス',

    'modal.close': '閉じる',
    'modal.closeMap': '閉じる [M]',
    /* V1-Mystery-Board: 第一卷調査ボード / メインガイド / 幕ブリーフィング */
    'codex.mystery.title': '第一巻 · 調査ボード',
    'codex.mystery.chains': '幕間ストーリーチェーン',
    'codex.mystery.keyItems': 'キーアイテム',
    'codex.mystery.discovered': '接続済み',
    'codex.mystery.undiscovered': '未発見',
    'codex.mystery.acts': '関連幕',
    'codex.mystery.keyFound': '入手済み',
    'codex.mystery.keyMissing': '未入手',
    'hud.vol1Guide': '第一巻メイン',
    'campaign.vol1Guide': '第一巻メインクエスト',
    'map.actBriefing': '幕ブリーフィング',
    'map.actBestiary': '図鑑',
    'modal.upgrades.title': '強化の金床',
    'modal.upgrades.subtitle': 'すべての挑戦に引き継がれる恒久ステータス強化',
    'modal.upgrades.maxed': '最大',
    'modal.upgrades.cost': '{cost} ジェム',
    'modal.armory.title': '聖域武器庫',
    'modal.armory.subtitle': 'ソウルジェムやボス討伐で武器を解放し、初期装備を選択',
    'modal.armory.bossPrefix': 'ボス: {boss}',
    'modal.armory.equipped': '装備中',
    'modal.armory.equipStarter': '初期装備にする',
    'modal.armory.unlock': '解放 · {cost} ジェム',
    'modal.chronicle.title': '年代記＆モンスター図鑑',
    'modal.chronicle.subtitle': '累計探索記録、ボス討伐報酬、エリア進行度',
    'modal.chronicle.bestFloor': '最高階層',
    'modal.chronicle.totalRuns': '総出撃数',
    'modal.chronicle.foesSlain': '討伐数',
    'modal.chronicle.armory': '武器収集',
    'modal.chronicle.guardians': '地下墓所の守護ボス',
    'modal.chronicle.defeated': '討伐済',
    'modal.chronicle.undiscovered': '未発見',
    'modal.cryptGate.title': 'ルーン地下墓所の門',
    'modal.cryptGate.subtitle': '1-1から開始するか、解放済みエリアへ直接転送',
    'modal.cryptGate.floors': '階層 {range}',
    'modal.cryptGate.boss': 'ボス: {boss}',
    'modal.cryptGate.stipend': '初期資金 +{coins}G 付き',
    'modal.cryptGate.classic': '王道のローグライト踏破モード',
    'modal.cryptGate.enter': '{floor} へ突入',
    'modal.cryptGate.locked': '未解放 · {hint}',
    'modal.heroes.title': '守護者名簿',
    'modal.heroes.subtitle': '操作キャラクターを選択 — それぞれ固有の外見・特性・スキルを持つ',
    'modal.heroes.active': '選択中の守護者',
    'modal.heroes.select': '{hero} を選択',

    'pause.title': '一時停止',
    'perk.title': '強化をひとつ選べ',
    'perk.hint': '3択 — 矢数キー/クリックで選択、Enterで決定',
    'perk.bossRefill': 'ボス報酬：シールド +1',
    'pause.autoAim': '自動照準',
    'pause.manual': '手動照準',
    'pause.bgmOn': 'BGM オン',
    'pause.bgmOff': 'BGM オフ',
    'pause.sfxOn': 'SE オン',
    'pause.sfxOff': 'SE オフ',
    'pause.language': '言語',
    'pause.resume': '再開する',
    'pause.restart': '最初からやり直す',
    'pause.sanctuaryHub': '聖域ハブへ戻る',
    'pause.titleScreen': 'タイトル画面へ',
    'pause.controls': 'WASD 移動 · マウス 射撃 · Space スキル · Tab 照準 · M マップ',
    'pause.controlsPad': 'スティック 移動 · RT 射撃 · (B) スキル · (Select) 照準',

    'map.header': '階層 {floor} · {biome}',
    'map.stats': '制圧部屋: {cleared}/{total} · 討伐数: {kills}',
    'map.legend.current': '現在地',
    'map.legend.start': '入口',
    'map.legend.treasure': '宝箱部屋',
    'map.legend.merchant': '行商人',
    'map.legend.portal': '脱出ポータル',
    'map.legend.boss': 'ボス部屋',
    'map.legend.event': 'イベント部屋',
    'map.legend.shrine': '祠の部屋',
    'map.legend.forge': '鍛冶炉の部屋',
    'map.legend.elite': '精鋭部屋',

    'summary.victory': '地下墓所制覇',
    'summary.defeat': '力尽きた…',
    'summary.victoryDesc': '紅蓮の覇王を打ち倒し、鉄の地下墓所を制覇した！',
    'summary.defeatDesc': '階層 {floor} で敗北。聖域でソウルジェムを使い強化しよう。',
    'summary.floorReached': '到達階層',
    'summary.enemiesDefeated': '倒した敵',
    'summary.bossesSlain': '倒したボス',
    'summary.runDuration': '経過時間',
    'summary.gemsCollected': '獲得ソウルジェム',
    'summary.completionBonus': 'クリアボーナス',
    'summary.totalGemsKept': '持ち帰りジェム合計',
    'summary.permanentUnlocks': '恒久アンロック',
    'summary.weapons': '武器: {list}',
    'summary.shortcuts': 'ショートカット: {list}',
    'summary.playAgain': 'もう一度挑戦',
    'summary.sanctuaryUpgrades': '聖域で強化',

    'banner.hubTitle': '聖域ハブ',
    'banner.fragmentFound': 'アーカイブ断片を回収',
    'banner.hubSubtitle': '装備を鍛え、試し撃ちをして地下墓所の門へ挑もう',
    'banner.floorTitle': '階層 {floor}',
    'banner.bossConquered': 'ボス撃破！',
    'banner.unlockedItem': '{item} を解放',
    'banner.shortcutItem': '近道解放: {biome}',

    'prompt.buy': '{name} を購入',
    'prompt.equip': '{name} を装備',
    'prompt.buyHeal': '回復ポーションを購入 (+{val} HP)',
    'prompt.buyEnergy': 'エネルギークリスタルを購入 (+{val} EN)',

    'buff.offense': '{trait} · 攻撃 +{pct}%',
    'buff.defense': 'イージスシールド · 最大 {max}',
    'buff.hasteActive': 'ヘイストブリッツ発動中！',
    'buff.fortune': '幸運 · ドロップ +{pct}%',

    'rarity.common': 'コモン',
    'rarity.rare': 'レア',
    'rarity.epic': 'エピック',
    'rarity.legendary': 'レジェンダリー',

    'kind.bullet': '実弾',
    'kind.spread': '散弾',
    'kind.laser': 'レーザー',
    'kind.rocket': '爆発',
    'kind.melee': '近接',
    'kind.homing': '追尾',
    'kind.cryo': '氷結',
    'kind.poison': '毒',

    'prop.CRYPT GATE': '地下墓所の門',
    'prop.UPGRADE ANVIL': '強化の金床',
    'prop.WEAPON ARMORY': '聖域武器庫',
    'prop.CHRONICLE': '年代記の机',
    'prop.TEST DUMMY': '試射カカシ',
    'prop.BOSS CHEST': 'ボス宝箱',
    'prop.DESCEND PORTAL': '次層ポータル',
    'prop.CLAIM VICTORY': '勝利の栄冠',
    'prop.TREASURE CHEST': '宝箱',
    'prop.MYSTIC MERCHANT': '神秘の商人',
  },

  ko: {
    'title.subtitle': '32비트 픽셀 로그라이트 던전 슈터 · 수호자를 선택하세요',
    'title.bestFloor': '최고 층수 {floor}',
    'title.soulGems': '소울 젬 {gems}',
    'title.heroesCount': '영웅 {count}/{total}',
    'title.weaponsCount': '무기 {count}/{total}',
    'title.skillPrefix': '스킬 [SPACE] — {name}:',
    'title.traitPrefix': '특성 ({name}):',
    'title.startRunAs': '{hero}(으)로 출격',
    'title.sanctuaryHub': '성역 허브',
    'title.controls': 'WASD 이동 · 마우스 사격 · Space 특수 스킬 · Q 무기 교체 · Tab 자동 조준 · M 지도 · E 상호작용 · Esc 일시정지',
    'title.controlsPad': '스틱 이동 · RT 사격 · (B) 스킬 · (Select) 조준 · (Start) 일시정지 · (A) 상호작용 · (Y) 가방',

    'save.title': '세이브 백업',
    'save.export': '세이브 내보내기',
    'save.import': '세이브 가져오기',
    'save.okCopied': '클립보드에 복사하고 백업 파일을 다운로드했습니다',
    'save.okExported': '백업 파일을 다운로드했습니다',
    'save.okImported': '세이브를 가져와 적용했습니다',
    'save.errInvalid': '가져오기 실패: 올바른 세이브 JSON이 아닙니다',
    'save.errSchema': '가져오기 실패: 호환되지 않는 세이브 버전입니다',
    /* M5-B: 설정(독립 볼륨 슬라이더 / 화면 흔들림 / 전체 화면) */
    'settings.title': '설정',
    'settings.bgmVolume': 'BGM 볼륨',
    'settings.sfxVolume': '효과음 볼륨',
    'settings.shake': '흔들림 켬',
    'settings.shakeOff': '흔들림 끔',
    'settings.fullscreen': '전체 화면',
    'settings.window': '창 모드',

    'stat.hp': 'HP',
    'stat.shd': '실드',
    'stat.en': 'EN',
    'stat.spd': '속도',
    'stat.dmg': '공격',
    'stat.crt': '치명',
    'stat.spr': '확산',
    'stat.gems': '젬',

    'hud.hpLabel': 'HP: {hp}/{maxHp}',
    'hud.switchHeroHint': '{name} ({title}) — 클릭하여 영웅 변경',
    'hud.aimAuto': '조준: 자동 [TAB]',
    'hud.aimManual': '조준: 수동 [TAB]',
    'hud.toggleAimTitle': '자동 조준 전환 (Tab)',
    'hud.enraged': '광폭화',
    'hud.bossEncounter': '보스 조우',
    /* V1-Boss-And-Build-Polish: 卷一 Boss 击杀高潮横幅 + 背包配装汇总/安全分解 */
    'hud.bossDefeated': '보스 격파',
    'bag.bonusTitle': '장착 세팅 보너스 합계',
    'bag.bonusEmpty': '장착 장비 보너스가 아직 없습니다',
    'bag.salvageDuplicates': '중복 장비 분해 (×{n} → +{gems} 젬)',
    'bag.salvageDuplicatesTip': '미장착 중복만 분해 · 종류별 1개는 항상 보존',
    'hud.soulGems': '소울 젬',
    'hud.totalSoulGems': '보유 소울 젬',
    'hud.dungeonGold': '던전 골드',
    'hud.sanctuaryHub': '성역 허브',
    'hud.day': '{day}일차',
    'hud.interactKey': '상호작용 [E]',
    'hud.menuKey': '메뉴 [ESC]',
    'hud.mapKey': '지도 [M]',
    'hud.floorLabel': '층수: {floor}',
    'hud.openMapTitle': '층 지도 열기 (M)',
    'hud.mapHint': '[M] 지도',
    'hud.active': '활성',
    'hud.space': 'SPACE',
    'hud.skillTitle': '{skill} — SPACE 키로 발동',
    'hud.weaponTitle': '{name} (에너지 {cost}) — {slot} 또는 Q로 교체',
    'hud.musicOn': '배경음 켜짐 — 클릭하여 음소거',
    'hud.musicOff': '배경음 꺼짐 — 클릭하여 켜기',
    'hud.sfxOn': '효과음 켜짐 — 클릭하여 음소거',
    'hud.sfxOff': '효과음 꺼짐 — 클릭하여 켜기',
    'hud.pauseTitle': '일시정지 (Esc)',
    'hud.langTitle': '언어 변경',
    'hud.btnHeroes': '영웅',
    'hud.btnUpgrades': '강화',
    'hud.btnArmory': '무기고',
    'hud.btnChronicle': '연대기',
    'hud.btnCryptGate': '지하묘지 문',

    'status.SAFE': '안전',
    'status.DANGER': '위험',
    'status.BOSS': '보스',

    'modal.close': '닫기',
    'modal.closeMap': '닫기 [M]',
    /* V1-Mystery-Board: 1권 조사 보드 / 메인 가이드 / 막 브리핑 */
    'codex.mystery.title': '1권 · 조사 보드',
    'codex.mystery.chains': '막 간 스토리 체인',
    'codex.mystery.keyItems': '핵심 증거',
    'codex.mystery.discovered': '연결됨',
    'codex.mystery.undiscovered': '미발견',
    'codex.mystery.acts': '관련 막',
    'codex.mystery.keyFound': '획득',
    'codex.mystery.keyMissing': '미획득',
    'hud.vol1Guide': '1권 메인',
    'campaign.vol1Guide': '1권 메인 퀘스트',
    'map.actBriefing': '막 브리핑',
    'map.actBestiary': '도감',
    'modal.upgrades.title': '강화 모루',
    'modal.upgrades.subtitle': '모든 탐험에 영구 적용되는 캐릭터 능력치 강화',
    'modal.upgrades.maxed': '최대',
    'modal.upgrades.cost': '{cost} 젬',
    'modal.armory.title': '무기고',
    'modal.armory.subtitle': '소울 젬 또는 보스 처치로 무기를 해금하고 시작 무기를 장착하세요',
    'modal.armory.bossPrefix': '보스: {boss}',
    'modal.armory.equipped': '장착 중',
    'modal.armory.equipStarter': '시작 무기로 장착',
    'modal.armory.unlock': '해금 · {cost} 젬',
    'modal.chronicle.title': '탐험 연대기 & 도감',
    'modal.chronicle.subtitle': '누적 던전 기록, 보스 현상금 및 구역 진행도',
    'modal.chronicle.bestFloor': '최고 층수',
    'modal.chronicle.totalRuns': '총 출격',
    'modal.chronicle.foesSlain': '처치한 적',
    'modal.chronicle.armory': '무기 해금',
    'modal.chronicle.guardians': '지하묘지 수호 보스',
    'modal.chronicle.defeated': '처치 완료',
    'modal.chronicle.undiscovered': '미발견',
    'modal.cryptGate.title': '룬 지하묘지 차원문',
    'modal.cryptGate.subtitle': '1-1층부터 정석 도전하거나 해금된 구역으로 바로 이동',
    'modal.cryptGate.floors': '층수 {range}',
    'modal.cryptGate.boss': '보스: {boss}',
    'modal.cryptGate.stipend': '시작 자금 +{coins}G 지급',
    'modal.cryptGate.classic': '클래식 로그라이트 풀 런',
    'modal.cryptGate.enter': '{floor} 입장',
    'modal.cryptGate.locked': '잠김 · {hint}',
    'modal.heroes.title': '수호자 명단',
    'modal.heroes.subtitle': '플레이할 영웅을 선택하세요 — 각자 고유 외형, 특성, 특수 스킬 보유',
    'modal.heroes.active': '선택된 수호자',
    'modal.heroes.select': '{hero} 선택',

    'pause.title': '일시정지',
    'perk.title': '강화 하나를 선택',
    'perk.hint': '셋 중 하나 — 방향키/클릭 선택, Enter 확정',
    'perk.bossRefill': '보스 보상：실드 +1',
    'pause.autoAim': '자동 조준',
    'pause.manual': '수동 조준',
    'pause.bgmOn': 'BGM 켜짐',
    'pause.bgmOff': 'BGM 꺼짐',
    'pause.sfxOn': 'SFX 켜짐',
    'pause.sfxOff': 'SFX 꺼짐',
    'pause.language': '언어',
    'pause.resume': '계속하기',
    'pause.restart': '다시 시작',
    'pause.sanctuaryHub': '성역 허브로',
    'pause.titleScreen': '타이틀 화면',
    'pause.controls': 'WASD 이동 · 마우스 사격 · Space 스킬 · Tab 조준 · M 지도',
    'pause.controlsPad': '스틱 이동 · RT 사격 · (B) 스킬 · (Select) 조준',

    'map.header': '{floor}층 · {biome}',
    'map.stats': '클리어한 방: {cleared}/{total} · 처치: {kills}',
    'map.legend.current': '현재 위치',
    'map.legend.start': '입구',
    'map.legend.treasure': '보물 상자',
    'map.legend.merchant': '신비 상점',
    'map.legend.portal': '출구 포탈',
    'map.legend.boss': '보스 방',
    'map.legend.event': '이벤트 방',
    'map.legend.shrine': '성소 방',
    'map.legend.forge': '재련로 방',
    'map.legend.elite': '정예 방',

    'summary.victory': '지하묘지 정복',
    'summary.defeat': '전투 불능',
    'summary.victoryDesc': '진홍의 군주가 쓰러졌습니다. 철의 지하묘지는 당신의 것입니다!',
    'summary.defeatDesc': '{floor}층에서 패배했습니다. 성역에서 소울 젬으로 강화하세요.',
    'summary.floorReached': '도달 층수',
    'summary.enemiesDefeated': '처치한 적',
    'summary.bossesSlain': '처치한 보스',
    'summary.runDuration': '탐험 시간',
    'summary.gemsCollected': '획득 소울 젬',
    'summary.completionBonus': '클리어 보너스',
    'summary.totalGemsKept': '총 획득 소울 젬',
    'summary.permanentUnlocks': '영구 해금 보상',
    'summary.weapons': '무기: {list}',
    'summary.shortcuts': '지름길: {list}',
    'summary.playAgain': '다시 도전',
    'summary.sanctuaryUpgrades': '성역 강화로',

    'banner.hubTitle': '성역 허브',
    'banner.fragmentFound': '아카이브 파편 획득',
    'banner.hubSubtitle': '장비를 강화하고 무기를 시험한 뒤 지하묘지 문으로 향하세요',
    'banner.floorTitle': '{floor}층',
    'banner.bossConquered': '보스 처치!',
    'banner.unlockedItem': '{item} 해금',
    'banner.shortcutItem': '지름길: {biome}',

    'prompt.buy': '{name} 구매',
    'prompt.equip': '{name} 장착',
    'prompt.buyHeal': '체력 물약 구매 (+{val} HP)',
    'prompt.buyEnergy': '에너지 수정 구매 (+{val} EN)',

    'buff.offense': '{trait} · 공격력 +{pct}%',
    'buff.defense': '이지스 실드 · 최대 {max}',
    'buff.hasteActive': '헤이스트 블리츠 발동 중!',
    'buff.fortune': '행운 · 드롭 +{pct}%',

    'rarity.common': '일반',
    'rarity.rare': '희귀',
    'rarity.epic': '영웅',
    'rarity.legendary': '전설',

    'kind.bullet': '탄환',
    'kind.spread': '산탄',
    'kind.laser': '레이저',
    'kind.rocket': '폭발',
    'kind.melee': '근접',
    'kind.homing': '유도',
    'kind.cryo': '빙결',
    'kind.poison': '독성',

    'prop.CRYPT GATE': '지하묘지 문',
    'prop.UPGRADE ANVIL': '강화 모루',
    'prop.WEAPON ARMORY': '무기고',
    'prop.CHRONICLE': '연대기 책상',
    'prop.TEST DUMMY': '훈련 허수아비',
    'prop.BOSS CHEST': '보스 상자',
    'prop.DESCEND PORTAL': '다음 층 포탈',
    'prop.CLAIM VICTORY': '승리 쟁취',
    'prop.TREASURE CHEST': '보물 상자',
    'prop.MYSTIC MERCHANT': '신비 상인',
  },

  es: {
    'title.subtitle': 'Shooter Roguelite Pixel 32-Bit · Elige tu Guardián',
    'title.bestFloor': 'MEJOR PISO {floor}',
    'title.soulGems': '{gems} GEMAS ALMA',
    'title.heroesCount': 'HÉROES {count}/{total}',
    'title.weaponsCount': 'ARMAS {count}/{total}',
    'title.skillPrefix': 'Habilidad [SPACE] — {name}:',
    'title.traitPrefix': 'Rasgo ({name}):',
    'title.startRunAs': 'Iniciar con {hero}',
    'title.sanctuaryHub': 'Santuario',
    'title.controls': 'WASD Mover · Ratón Disparar · Espacio Habilidad · Q Cambiar · Tab Autoapuntado · M Mapa · E Interactuar · Esc Pausa',
    'title.controlsPad': 'Stick Mover · RT Disparar · (B) Habilidad · (Select) Mira · (Start) Pausa · (A) Interactuar · (Y) Bolsa',

    'save.title': 'COPIA DE GUARDADO',
    'save.export': 'Exportar partida',
    'save.import': 'Importar partida',
    'save.okCopied': 'Copiado al portapapeles · copia descargada',
    'save.okExported': 'Archivo de copia descargado',
    'save.okImported': 'Partida importada y aplicada',
    'save.errInvalid': 'Error al importar: no es un JSON de partida válido',
    'save.errSchema': 'Error al importar: versión de partida incompatible',
    /* M5-B: ajustes (sliders de volumen / vibración / pantalla completa) */
    'settings.title': 'AJUSTES',
    'settings.bgmVolume': 'VOL. MÚSICA',
    'settings.sfxVolume': 'VOL. EFECTOS',
    'settings.shake': 'VIBRACIÓN SÍ',
    'settings.shakeOff': 'VIBRACIÓN NO',
    'settings.fullscreen': 'PANTALLA COMPLETA',
    'settings.window': 'VENTANA',

    'stat.hp': 'PV',
    'stat.shd': 'ESC',
    'stat.en': 'EN',
    'stat.spd': 'VEL',
    'stat.dmg': 'DAÑO',
    'stat.crt': 'CRÍT',
    'stat.spr': 'DISP',
    'stat.gems': 'GEMAS',

    'hud.hpLabel': 'PV: {hp}/{maxHp}',
    'hud.switchHeroHint': '{name} ({title}) — Clic para cambiar héroe',
    'hud.aimAuto': 'MIRA: AUTO [TAB]',
    'hud.aimManual': 'MIRA: MANUAL [TAB]',
    'hud.toggleAimTitle': 'Alternar autoapuntado (Tab)',
    'hud.enraged': 'FURIOSO',
    'hud.bossEncounter': 'ENCUENTRO DE JEFE',
    /* V1-Boss-And-Build-Polish: 卷一 Boss 击杀高潮横幅 + 背包配装汇总/安全分解 */
    'hud.bossDefeated': 'JEFE DERROTADO',
    'bag.bonusTitle': 'BONIFICACIONES DEL EQUIPO',
    'bag.bonusEmpty': 'Aún sin bonificaciones de equipo',
    'bag.salvageDuplicates': 'Desguazar duplicados (×{n} → +{gems} gemas)',
    'bag.salvageDuplicatesTip': 'Solo duplicados sin equipar · siempre se conserva uno',
    'hud.soulGems': 'Gemas Alma',
    'hud.totalSoulGems': 'Gemas de Alma Totales',
    'hud.dungeonGold': 'Oro de Mazmorra',
    'hud.sanctuaryHub': 'Santuario',
    'hud.day': 'Día {day}',
    'hud.interactKey': 'Interactuar [E]',
    'hud.menuKey': 'Menú [ESC]',
    'hud.mapKey': 'Mapa [M]',
    'hud.floorLabel': 'PISO: {floor}',
    'hud.openMapTitle': 'Abrir mapa del piso (M)',
    'hud.mapHint': '[M] MAPA',
    'hud.active': 'ACTIVO',
    'hud.space': 'SPACE',
    'hud.skillTitle': '{skill} — Pulsa SPACE',
    'hud.weaponTitle': '{name} ({cost} Energía) — Pulsa {slot} o Q',
    'hud.musicOn': 'Música activada — Clic para silenciar',
    'hud.musicOff': 'Música silenciada — Clic para activar',
    'hud.sfxOn': 'SFX activados — Clic para silenciar',
    'hud.sfxOff': 'SFX silenciados — Clic para activar',
    'hud.pauseTitle': 'Pausa (Esc)',
    'hud.langTitle': 'Cambiar idioma',
    'hud.btnHeroes': 'Héroes',
    'hud.btnUpgrades': 'Mejoras',
    'hud.btnArmory': 'Armería',
    'hud.btnChronicle': 'Crónica',
    'hud.btnCryptGate': 'Portal Cripta',

    'status.SAFE': 'SEGURO',
    'status.DANGER': 'PELIGRO',
    'status.BOSS': 'JEFE',

    'modal.close': 'Cerrar',
    'modal.closeMap': 'Cerrar [M]',
    /* V1-Mystery-Board: vol-1 investigation board / main-quest guide / act briefing */
    'codex.mystery.title': 'VOL. 1 · TABLERO DE INVESTIGACIÓN',
    'codex.mystery.chains': 'CADENAS DE HISTORIA ENTRE ACTOS',
    'codex.mystery.keyItems': 'EVIDENCIA CLAVE',
    'codex.mystery.discovered': 'CONECTADA',
    'codex.mystery.undiscovered': 'SIN DESCUBRIR',
    'codex.mystery.acts': 'Actos',
    'codex.mystery.keyFound': 'RECUPERADA',
    'codex.mystery.keyMissing': 'FALTA',
    'hud.vol1Guide': 'TRAMA VOL. 1',
    'campaign.vol1Guide': 'TRAMA PRINCIPAL VOL. 1',
    'map.actBriefing': 'RESUMEN DEL ACTO',
    'map.actBestiary': 'Bestiario',
    'modal.upgrades.title': 'YUNQUE DE MEJORAS',
    'modal.upgrades.subtitle': 'Mejoras permanentes que se conservan en todas las partidas',
    'modal.upgrades.maxed': 'MÁX',
    'modal.upgrades.cost': '{cost} GEMAS',
    'modal.armory.title': 'ARMERÍA DEL SANTUARIO',
    'modal.armory.subtitle': 'Desbloquea armas con Gemas de Alma o jefes y elige tu arma inicial',
    'modal.armory.bossPrefix': 'Jefe: {boss}',
    'modal.armory.equipped': 'EQUIPADA',
    'modal.armory.equipStarter': 'EQUIPAR INICIAL',
    'modal.armory.unlock': 'DESBLOQUEAR · {cost} GEMAS',
    'modal.chronicle.title': 'CRÓNICA Y BESTIARIO',
    'modal.chronicle.subtitle': 'Récords históricos, recompensas de jefes y progreso de biomas',
    'modal.chronicle.bestFloor': 'MEJOR PISO',
    'modal.chronicle.totalRuns': 'PARTIDAS',
    'modal.chronicle.foesSlain': 'ENEMIGOS',
    'modal.chronicle.armory': 'ARMERÍA',
    'modal.chronicle.guardians': 'GUARDIANES DE LA CRIPTA',
    'modal.chronicle.defeated': 'DERROTADO',
    'modal.chronicle.undiscovered': 'SIN DESCUBRIR',
    'modal.cryptGate.title': 'PORTAL RÚNICO DE LA CRIPTA',
    'modal.cryptGate.subtitle': 'Inicia desde el Piso 1-1 o salta directo a un bioma desbloqueado',
    'modal.cryptGate.floors': 'PISOS {range}',
    'modal.cryptGate.boss': 'Jefe: {boss}',
    'modal.cryptGate.stipend': 'Incluye +{coins}G de oro inicial',
    'modal.cryptGate.classic': 'Descenso roguelite clásico completo',
    'modal.cryptGate.enter': 'Entrar {floor}',
    'modal.cryptGate.locked': 'BLOQUEADO · {hint}',
    'modal.heroes.title': 'LISTA DE GUARDIANES',
    'modal.heroes.subtitle': 'Elige tu personaje — cada uno tiene aspecto, rasgo y habilidad únicos',
    'modal.heroes.active': 'Guardián Activo',
    'modal.heroes.select': 'Elegir a {hero}',

    'pause.title': 'PAUSA',
    'perk.title': 'ELIGE UNA MEJORA',
    'perk.hint': 'Elige una de tres — flechas/clic, Enter para confirmar',
    'perk.bossRefill': 'Botín de jefe: +1 Escudo',
    'pause.autoAim': 'AUTO MIRA',
    'pause.manual': 'MANUAL',
    'pause.bgmOn': 'MÚSICA SÍ',
    'pause.bgmOff': 'MÚSICA NO',
    'pause.sfxOn': 'SFX SÍ',
    'pause.sfxOff': 'SFX NO',
    'pause.language': 'IDIOMA',
    'pause.resume': 'Continuar',
    'pause.restart': 'Reiniciar Partida',
    'pause.sanctuaryHub': 'Volver al Santuario',
    'pause.titleScreen': 'Pantalla de Título',
    'pause.controls': 'WASD Mover · Ratón Disparar · Espacio Habilidad · Tab Mira · M Mapa',
    'pause.controlsPad': 'Stick Mover · RT Disparar · (B) Habilidad · (Select) Mira',

    'map.header': 'PISO {floor} · {biome}',
    'map.stats': 'Salas despejadas: {cleared}/{total} · Bajas: {kills}',
    'map.legend.current': 'Tu Sala',
    'map.legend.start': 'Entrada',
    'map.legend.treasure': 'Sala del Tesoro',
    'map.legend.merchant': 'Tienda Mercader',
    'map.legend.portal': 'Portal de Salida',
    'map.legend.boss': 'Arena del Jefe',
    'map.legend.event': 'Sala de Eventos',
    'map.legend.shrine': 'Sala del Santuario',
    'map.legend.forge': 'Sala de la Forja',
    'map.legend.elite': 'Sala de Élite',

    'summary.victory': 'CRIPTA CONQUISTADA',
    'summary.defeat': 'CAÍDO EN BATALLA',
    'summary.victoryDesc': 'El Señor Carmesí ha caído. La Cripta de Hierro es tuya.',
    'summary.defeatDesc': 'Derrotado en el Piso {floor}. Usa Gemas de Alma en el Santuario para fortalecerte.',
    'summary.floorReached': 'Piso Alcanzado',
    'summary.enemiesDefeated': 'Enemigos Derrotados',
    'summary.bossesSlain': 'Jefes Vencidos',
    'summary.runDuration': 'Duración',
    'summary.gemsCollected': 'Gemas Recolectadas',
    'summary.completionBonus': 'Bono de Victoria',
    'summary.totalGemsKept': 'Total Gemas Conservadas',
    'summary.permanentUnlocks': 'DESBLOQUEOS PERMANENTES',
    'summary.weapons': 'Armas: {list}',
    'summary.shortcuts': 'Atajos: {list}',
    'summary.playAgain': 'Jugar de Nuevo',
    'summary.sanctuaryUpgrades': 'Mejoras del Santuario',

    'banner.hubTitle': 'SANTUARIO',
    'banner.fragmentFound': 'FRAGMENTO DE ARCHIVO RECUPERADO',
    'banner.hubSubtitle': 'Forja mejoras, prueba armas o cruza el Portal de la Cripta',
    'banner.floorTitle': 'PISO {floor}',
    'banner.bossConquered': 'JEFE DERROTADO',
    'banner.unlockedItem': 'Desbloqueado: {item}',
    'banner.shortcutItem': 'Atajo: {biome}',

    'prompt.buy': 'COMPRAR {name}',
    'prompt.equip': 'EQUIPAR {name}',
    'prompt.buyHeal': 'COMPRAR POCIÓN (+{val} PV)',
    'prompt.buyEnergy': 'COMPRAR CRISTAL (+{val} EN)',

    'buff.offense': '{trait} · +{pct}% DAÑO',
    'buff.defense': 'Escudo Égida · {max} Máx',
    'buff.hasteActive': '¡Blitz Veloz Activo!',
    'buff.fortune': 'Fortuna · +{pct}% Botín',

    'rarity.common': 'Común',
    'rarity.rare': 'Rara',
    'rarity.epic': 'Épica',
    'rarity.legendary': 'Legendaria',

    'kind.bullet': 'Balística',
    'kind.spread': 'Dispersión',
    'kind.laser': 'Láser',
    'kind.rocket': 'Explosivo',
    'kind.melee': 'Cuerpo a cuerpo',
    'kind.homing': 'Teledirigido',
    'kind.cryo': 'Criogénico',
    'kind.poison': 'Veneno',

    'prop.CRYPT GATE': 'PORTAL CRIPTA',
    'prop.UPGRADE ANVIL': 'YUNQUE MEJORAS',
    'prop.WEAPON ARMORY': 'ARMERÍA',
    'prop.CHRONICLE': 'CRÓNICA',
    'prop.TEST DUMMY': 'MUÑECO PRUEBAS',
    'prop.BOSS CHEST': 'COFRE DE JEFE',
    'prop.DESCEND PORTAL': 'PORTAL DESCENSO',
    'prop.CLAIM VICTORY': 'RECLAMAR VICTORIA',
    'prop.TREASURE CHEST': 'COFRE DEL TESORO',
    'prop.MYSTIC MERCHANT': 'MERCADER MÍSTICO',
  },
} as const;

export type TranslationKey = keyof typeof UI_STRINGS.en;

/**
 * V1-E QA hook: keys missing from each non-en UI_STRINGS table vs en
 * (all-empty = full parity; missing keys already fall back to en in t()).
 */
export function translationKeyParity(): Record<LanguageCode, string[]> {
  const enKeys = Object.keys(UI_STRINGS.en);
  const out = {} as Record<LanguageCode, string[]>;
  for (const lang of Object.keys(UI_STRINGS) as LanguageCode[]) {
    if (lang === 'en') continue;
    const dict = UI_STRINGS[lang] as Record<string, string | undefined>;
    out[lang] = enKeys.filter((k) => !dict[k]);
  }
  return out;
}

export function t(key: TranslationKey, lang: LanguageCode = currentLanguage): string {
  const dict = UI_STRINGS[lang] || UI_STRINGS.en;
  return dict[key] ?? UI_STRINGS.en[key];
}

export function tf(
  key: TranslationKey,
  vars: Record<string, string | number>,
  lang: LanguageCode = currentLanguage
): string {
  let str = t(key, lang);
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}

// ==================== ENTITY LOCALIZATIONS ====================

interface HeroLocale {
  name: string;
  title: string;
  skillName: string;
  skillShort: string;
  skillDesc: string;
  traitName: string;
  traitDesc: string;
  appearanceNote: string;
}

const HERO_LOCALES: Record<Exclude<LanguageCode, 'en'>, Record<HeroId, HeroLocale>> = {
  zh: {
    iron_knight: {
      name: '罗文爵士',
      title: '铁血骑士',
      skillName: '幻影突袭',
      skillShort: '闪避',
      skillDesc: '无敌高速冲刺，留下青色幽灵残影躲避弹幕。',
      traitName: '钢铁意志',
      traitDesc: '+1 护盾上限，缩短护盾恢复延迟。',
      appearanceNote: '红羽钢盔、琥珀目镜裂隙与铆钉重甲。',
    },
    blitz_striker: {
      name: '凯伦',
      title: '闪电突击手',
      skillName: '疾风突进',
      skillShort: '加速',
      skillDesc: '时空突进并进入 3.2 秒极速状态（移速 +38%，射速 +45%）。',
      traitName: '迅捷节奏',
      traitDesc: '+12% 移动速度与 +8% 暴击率。',
      appearanceNote: '金黄色刺猬短发、蔚蓝双眸与黄蓝闪电劲装。',
    },
    aeon_summoner: {
      name: '塞拉菲娜',
      title: '唤灵召唤师',
      skillName: '瓦尔法雷星爆',
      skillShort: '星爆',
      skillDesc: '清除周围敌方弹幕，回复 +2 护盾与 +25 能量，并释放 6 道追踪灵光。',
      traitName: '祈祷者祝福',
      traitDesc: '+50 能量上限，能量球回复量提升 +30%。',
      appearanceNote: '银簪栗色短发、翠绿与湛蓝异色瞳、花纹和服。',
    },
    crimson_ronin: {
      name: '维洛尔',
      title: '绯红浪人',
      skillName: '龙牙震击',
      skillShort: '龙牙',
      skillDesc: '释放 360° 绯红震荡波击碎近身敌人、湮灭弹幕并获得霸体。',
      traitName: '守护者之威',
      traitDesc: '+2 生命上限与 +20% 武器伤害。',
      appearanceNote: '灰白短发、圆形墨镜、眉骨伤疤与高领绯红风衣。',
    },
    void_arcanist: {
      name: '妮克莎拉',
      title: '虚空奥术师',
      skillName: '三元狂怒',
      skillShort: '奥术',
      skillDesc: '释放 9 枚追踪火、冰、雷奥术法球，兼具减速、穿透与爆炸效果。',
      traitName: '奥术精通',
      traitDesc: '+15% 伤害、+12% 暴击率与 +40 能量上限。',
      appearanceNote: '金钗乌黑盘发、锐利绯红双瞳与黑曜石毛领长袍。',
    },
    al_bhed_tinker: {
      name: '莱拉',
      title: '机械工匠',
      skillName: '阿尔贝德调合',
      skillShort: '调合',
      skillDesc: '敏捷后跳并投掷 3 枚炼金震爆弹（烈焰爆炸、寒冰减速、剧毒毒云）。',
      traitName: '机械拾荒者',
      traitDesc: '+10% 移动速度，金币与灵魂宝石掉落提升 +35%。',
      appearanceNote: '金色双麻花辫、黄铜绿镜护目镜、翠绿螺旋瞳与亮橙围巾。',
    },
  },
  ja: {
    iron_knight: {
      name: 'ローワン卿',
      title: '鉄の騎士',
      skillName: 'ファントムダッシュ',
      skillShort: '回避',
      skillDesc: '無敵の高速ダッシュで青い残像を残し弾幕を回避する。',
      traitName: '鉄壁の覚悟',
      traitDesc: '最大シールド+1、シールド回復待機時間を短縮。',
      appearanceNote: '赤い羽飾りの兜、琥珀色のバイザー、鋲打ちの鉄鎧。',
    },
    blitz_striker: {
      name: 'カエレン',
      title: 'ブリッツストライカー',
      skillName: 'ヘイストブリッツ',
      skillShort: '加速',
      skillDesc: '前方へ高速移動し3.2秒間ヘイスト状態（速度+38%、連射+45%）。',
      traitName: 'スウィフトテンポ',
      traitDesc: '移動速度+12%、会心率+8%。',
      appearanceNote: '逆立った金髪、青い瞳、黄と蒼のブリッツ衣装。',
    },
    aeon_summoner: {
      name: 'セラフィナ',
      title: '精霊召喚士',
      skillName: 'ヴァルファーレノヴァ',
      skillShort: '召喚',
      skillDesc: '周囲の敵弾を消去しシールド+2・EN+25回復、6発の追尾霊光を発射。',
      traitName: '祈り子の加護',
      traitDesc: '最大EN+50、エネルギー回復量+30%。',
      appearanceNote: '銀のかんざしの栗色ボブ、緑と青のオッドアイ、花柄の着物。',
    },
    crimson_ronin: {
      name: 'ヴァエロール',
      title: '紅蓮の浪人',
      skillName: 'ドラゴンファング',
      skillShort: '竜牙',
      skillDesc: '360°の紅蓮衝撃波で敵を粉砕し敵弾を消去、スーパーアーマーを得る。',
      traitName: 'ガードの剛力',
      traitDesc: '最大HP+2、武器ダメージ+20%。',
      appearanceNote: 'ロマンスグレーの髪、丸サングラス、額の傷と深紅のコート。',
    },
    void_arcanist: {
      name: 'ニクサラ',
      title: '虚空の魔導士',
      skillName: 'トリエレメントフューリー',
      skillShort: '魔導',
      skillDesc: '炎・氷・雷の追尾魔弾を9発放ち、減速・貫通・爆発を引き起こす。',
      traitName: '秘術の極み',
      traitDesc: 'ダメージ+15%、会心率+12%、最大EN+40。',
      appearanceNote: '金かんざしの黒髪アップ、紅い瞳、毛皮襟の黒曜石ドレス。',
    },
    al_bhed_tinker: {
      name: 'ライラ',
      title: '機械技師',
      skillName: 'アルベド調合',
      skillShort: '調合',
      skillDesc: '後方へ跳躍しつつ炎・氷・毒の3種錬金爆弾を同時投擲する。',
      traitName: 'マキナ回収屋',
      traitDesc: '移動速度+10%、ゴールドとソウルジェムのドロップ+35%。',
      appearanceNote: '金色の三つ編み、緑レンズのゴーグル、渦巻きの緑瞳と橙スカーフ。',
    },
  },
  ko: {
    iron_knight: {
      name: '로완 경',
      title: '강철 기사',
      skillName: '팬텀 대시',
      skillShort: '대시',
      skillDesc: '푸른 잔상을 남기며 무적 고속 돌진으로 탄막을 회피합니다.',
      traitName: '철벽의 결의',
      traitDesc: '최대 실드 +1 및 실드 재생 대기시간 단축.',
      appearanceNote: '붉은 깃털 투구, 호박빛 바이저, 리벳 강철 판금갑.',
    },
    blitz_striker: {
      name: '카엘렌',
      title: '블리츠 스트라이커',
      skillName: '헤이스트 블리츠',
      skillShort: '가속',
      skillDesc: '전방 대시 후 3.2초간 가속 상태 진입 (이동속도 +38%, 연사 +45%).',
      traitName: '신속한 템포',
      traitDesc: '이동속도 +12% 및 치명타 확률 +8%.',
      appearanceNote: '뾰족한 금발, 푸른 눈동자, 노랑·코발트 블리츠 복장.',
    },
    aeon_summoner: {
      name: '세라피나',
      title: '정령 소환사',
      skillName: '발레포르 노바',
      skillShort: '노바',
      skillDesc: '주변 적 탄환을 제거하고 실드 +2·에너지 +25 회복 후 유도 영혼광선 6발 발사.',
      traitName: '기도자의 축복',
      traitDesc: '최대 에너지 +50 및 에너지 오브 회복량 +30%.',
      appearanceNote: '은비녀 단발머리, 초록·파랑 오드아이, 꽃무늬 기모노.',
    },
    crimson_ronin: {
      name: '바엘로르',
      title: '진홍의 낭인',
      skillName: '드래곤 팽',
      skillShort: '용아',
      skillDesc: '360° 진홍 충격파로 주변 적을 강타하고 탄환을 지우며 슈퍼아머 획득.',
      traitName: '수호자의 위력',
      traitDesc: '최대 HP +2 및 무기 피해 +20%.',
      appearanceNote: '백발 섞인 머리, 둥근 선글라스, 이마 흉터, 붉은 하이칼라 코트.',
    },
    void_arcanist: {
      name: '닉사라',
      title: '공허의 마도사',
      skillName: '삼원소 격노',
      skillShort: '격노',
      skillDesc: '화염·빙결·번개 유도 마력구 9발을 날려 감속·관통·폭발 피해.',
      traitName: '비전 숙달',
      traitDesc: '피해 +15%, 치명타 +12%, 최대 에너지 +40.',
      appearanceNote: '금비녀 흑발 올림머리, 붉은 눈빛, 모피 장식 흑요석 드레스.',
    },
    al_bhed_tinker: {
      name: '라이라',
      title: '기계 공학자',
      skillName: '알베드 조합',
      skillShort: '조합',
      skillDesc: '뒤로 도약하며 화염·빙결·독성 연금 폭탄 3개를 투척합니다.',
      traitName: '마키나 수집가',
      traitDesc: '이동속도 +10%, 골드 및 소울 젬 드롭 +35%.',
      appearanceNote: '금발 양갈래, 황동 녹색 고글, 나선형 에메랄드 눈, 주황 스카프.',
    },
  },
  es: {
    iron_knight: {
      name: 'Sir Rowan',
      title: 'Caballero de Hierro',
      skillName: 'Impulso Fantasma',
      skillShort: 'DASH',
      skillDesc: 'Esquiva invulnerable a alta velocidad dejando estelas espectrales cian.',
      traitName: 'Voluntad Férrea',
      traitDesc: '+1 Escudo Máx. y recarga de escudo más rápida.',
      appearanceNote: 'Yelmo de acero con penacho, visor ámbar y armadura remachada.',
    },
    blitz_striker: {
      name: 'Kaelen',
      title: 'Atacante Relámpago',
      skillName: 'Blitz Veloz',
      skillShort: 'PRISA',
      skillDesc: 'Avance crono y 3.2s de Prisa (+38% velocidad, +45% cadencia).',
      traitName: 'Ritmo Veloz',
      traitDesc: '+12% Velocidad de movimiento y +8% Prob. Crítico.',
      appearanceNote: 'Cabello rubio puntiagudo, ojos azul cielo y túnica cobalto.',
    },
    aeon_summoner: {
      name: 'Seraphina',
      title: 'Invocadora Espiritual',
      skillName: 'Nova Valefor',
      skillShort: 'EÓN',
      skillDesc: 'Borra proyectiles cercanos, restaura +2 Escudo y +25 Energía y lanza 6 rayos guiados.',
      traitName: 'Bendición del Orante',
      traitDesc: '+50 Energía Máx. y +30% recuperación de orbes de energía.',
      appearanceNote: 'Media melena castaña con horquillas, heterocromía y kimono floral.',
    },
    crimson_ronin: {
      name: 'Vaelor',
      title: 'Ronin Carmesí',
      skillName: 'Colmillo Dragón',
      skillShort: 'GARRA',
      skillDesc: 'Onda sísmica carmesí de 360° que aplasta enemigos, borra balas y otorga superarmadura.',
      traitName: 'Fuerza del Guardián',
      traitDesc: '+2 PV Máx. y +20% Daño de arma.',
      appearanceNote: 'Cabello entrecano, gafas oscuras redondas, cicatriz y abrigo carmesí.',
    },
    void_arcanist: {
      name: 'Nyxara',
      title: 'Arcanista del Vacío',
      skillName: 'Furia Elemental',
      skillShort: 'FURIA',
      skillDesc: 'Desata 9 orbes guiados de Fuego, Hielo y Rayo que ralentizan, perforan y explotan.',
      traitName: 'Maestría Arcana',
      traitDesc: '+15% Daño, +12% Crítico y +40 Energía Máx.',
      appearanceNote: 'Recogido negro con agujas doradas, ojos carmesí y vestido obsidiana.',
    },
    al_bhed_tinker: {
      name: 'Lyra',
      title: 'Inventora Machina',
      skillName: 'Mezcla Al Bhed',
      skillShort: 'MEZCLA',
      skillDesc: 'Salto atrás ágil lanzando 3 bombas alquímicas (Fuego, Hielo y Veneno).',
      traitName: 'Chatarrera Machina',
      traitDesc: '+10% Velocidad y +35% botín de Oro y Gemas de Alma.',
      appearanceNote: 'Trenzas rubias, gafas de latón verdes, ojos en espiral y bufanda naranja.',
    },
  },
};

export function tHero(hero: HeroDef, lang: LanguageCode = currentLanguage): HeroLocale {
  if (lang === 'en') return hero;
  return HERO_LOCALES[lang]?.[hero.id] ?? hero;
}

interface WeaponLocale {
  name: string;
  description: string;
  bossUnlock?: string;
}

const WEAPON_LOCALES: Record<Exclude<LanguageCode, 'en'>, Record<string, WeaponLocale>> = {
  zh: {
    thunder_halberd: { name: '雷鸣战戟', description: '宽幅劈砍战戟；每第三次命中召来链式闪电，跃向 3 名敌人（60% 伤害）。', bossUnlock: '残誓骑士' },
    cinderflask_launcher: { name: '烬火掷瓶器', description: '投出的瓶子留下 4 秒燃烧池，持续灼烧并阻挡深渊推进。', bossUnlock: '' },
    frost_nova_shard: { name: '霜星碎片', description: '扇形三枚冰晶，命中减速；同一目标 3 层即冻结 1.2 秒。', bossUnlock: '' },
    ricochet_chakram: { name: '回旋飞盘', description: '重型飞盘可在墙面弹射最多 4 次，每次保留 80% 伤害。', bossUnlock: '' },
    spirit_whistle: { name: '唤灵骨笛', description: '追踪灵体箭矢；击杀目标后唤起 6 秒的临时魂灵助战。', bossUnlock: '' },
    bloodletter_whip: { name: '噬血鞭', description: '中距离鞭击穿透 2 名敌人；暴击击杀回复 1 点生命（每房 2 次）。', bossUnlock: '' },
    gravity_censer: { name: '引力香炉', description: '投出引力球吸附 90px 内敌人 1.5 秒，随后 60 点爆炸。', bossUnlock: '霜镜女妖' },
    obsidian_fan: { name: '黑曜飞刃', description: '扇形三枚穿透黑曜刃；暴击时额外放出 1 枚（不耗能）。', bossUnlock: '' },
    echo_longbow: { name: '回音长弓', description: '蓄力 0.6 秒释放贯穿光束箭；击杀引发 80px 音爆。', bossUnlock: '' },
    solar_thurible: { name: '日轮香炉', description: '展开 3 枚环绕日火自动追踪敌人；同时存在时全队伤害 +8%。', bossUnlock: '深渊回响' },
    rusty_revolver: { name: '铁制左轮', description: '可靠的地牢手枪。零能量消耗，精准稳定。' },
    butchers_knife: { name: '屠夫斩刀', description: '沉重利刃，近身劈砍敌人并斩碎来袭弹幕。' },
    scattergun: { name: '地牢霰弹枪', description: '一次轰出 5 枚鹿弹，轻松清扫密集敌群。' },
    pulse_smg: { name: '黄铜脉冲冲锋枪', description: '高射速发条冲锋枪，持续火力压制。' },
    venom_crossbow: { name: '剧毒弩箭', description: '高暴击穿透毒箭，命中后附加持续腐蚀毒素。' },
    frost_lance: { name: '霜寒长枪', description: '穿透冰川长枪，命中使敌人寒冷并减速。', bossUnlock: '钢铁守望者' },
    twin_plasma: { name: '双联等离子枪', description: '同步射出双束等离子光弹，暴击威力致命。' },
    arc_railgun: { name: '电弧磁轨炮', description: '瞬发贯穿雷霆光束，洞穿直线上所有敌人。', bossUnlock: '冰霜大巫妖' },
    hellfire_launcher: { name: '地狱火火箭炮', description: '重型地牢火炮，发射大范围高爆烈焰炮弹。' },
    sunbreaker_staff: { name: '破日法杖', description: '召唤三枚追踪炽阳法球，自动折转锁定目标。', bossUnlock: '绯红霸主' },
  },
  ja: {
    rusty_revolver: { name: '鉄の拳銃', description: '信頼できるリボルバー。消費ENゼロで高精度。' },
    butchers_knife: { name: '肉切り包丁', description: '近接で敵を斬り裂き、飛来する敵弾も斬り落とす。' },
    scattergun: { name: '地下墓所散弾銃', description: '5発の散弾を同時発射し、密集した敵を一掃する。' },
    pulse_smg: { name: '真鍮パルスSMG', description: '高速連射の機械仕掛けサブマシンガン。' },
    venom_crossbow: { name: 'ヴェノムクロスボウ', description: '高会心の貫通毒矢で継続ダメージを与える。' },
    frost_lance: { name: 'フロストランス', description: '敵を貫通し凍えさせ減速させる氷槍ライフル。', bossUnlock: '鉄の番人' },
    twin_plasma: { name: 'ツインプラズマ拳銃', description: '2連プラズマ弾を同時発射し致命的クリティカルを狙う。' },
    arc_railgun: { name: 'アークレールガン', description: '直線上のすべての敵を貫く瞬時電撃ビーム。', bossUnlock: '氷結のアークリッチ' },
    hellfire_launcher: { name: 'ヘルファイア砲', description: '広範囲に爆発をもたらす重火器ロケットランチャー。' },
    sunbreaker_staff: { name: 'サンブレイカーの杖', description: '敵を追尾する3つの太陽魔弾を解き放つ。', bossUnlock: '紅蓮の覇王' },
  },
  ko: {
    rusty_revolver: { name: '강철 리볼버', description: '믿음직한 던전 권총. 에너지 소모 없이 안정적인 명중률.' },
    butchers_knife: { name: '도살자의 식칼', description: '근접한 적을 베고 날아오는 적 탄환을 파괴합니다.' },
    scattergun: { name: '지하묘지 산탄총', description: '5발의 산탄을 동시에 발사해 밀집한 적을 제압합니다.' },
    pulse_smg: { name: '황동 펄스 기관단총', description: '빠른 연사로 끊임없이 제압 사격을 퍼붓습니다.' },
    venom_crossbow: { name: '맹독 석궁', description: '높은 치명타의 관통 독화살로 부식 독 피해를 입힙니다.' },
    frost_lance: { name: '서리 창', description: '적을 관통하며 빙결 및 감속을 거는 얼음 창 소총.', bossUnlock: '강철 감시자' },
    twin_plasma: { name: '쌍발 플라즈마 권총', description: '치명적인 치명타를 지닌 쌍발 플라즈마 볼트를 발사합니다.' },
    arc_railgun: { name: '아크 레일건', description: '직선상의 모든 적을 관통하는 즉발 번개 광선.', bossUnlock: '빙결 아크리치' },
    hellfire_launcher: { name: '지옥불 발사기', description: '강력한 광역 폭발탄을 발사하는 중화기 포.' },
    sunbreaker_staff: { name: '태양파괴자 지팡이', description: '대상을 끝까지 추적하는 태양 구체 3개를 발사합니다.', bossUnlock: '진홍의 군주' },
  },
  es: {
    rusty_revolver: { name: 'Revólver de Hierro', description: 'Revólver fiable sin costo de energía y precisión constante.' },
    butchers_knife: { name: 'Cuchillo Carnicero', description: 'Corta enemigos de cerca y destruye proyectiles enemigos.' },
    scattergun: { name: 'Escopeta de Cripta', description: 'Dispara 5 perdigones que limpian salas abarrotadas.' },
    pulse_smg: { name: 'Subfusil de Latón', description: 'Subfusil mecánico de alta cadencia para fuego continuo.' },
    venom_crossbow: { name: 'Ballesta Venenosa', description: 'Virotes tóxicos perforantes con alto crítico y veneno.' },
    frost_lance: { name: 'Lanza Glacial', description: 'Rifle lanza perforante que congela y ralentiza enemigos.', bossUnlock: 'El Guardián de Hierro' },
    twin_plasma: { name: 'Pistolas Plasma Dobles', description: 'Dispara dos rayos de plasma sincronizados con alto crítico.' },
    arc_railgun: { name: 'Cañón de Riel Arco', description: 'Rayo eléctrico instantáneo que perfora a todos en línea.', bossUnlock: 'Archiliche Glacial' },
    hellfire_launcher: { name: 'Lanzador Fuego Infernal', description: 'Cañón pesado que dispara proyectiles de gran explosión.' },
    sunbreaker_staff: { name: 'Báculo Rompesol', description: 'Lanza tres orbes solares guiados que persiguen objetivos.', bossUnlock: 'Señor Carmesí' },
  },
};

export function tWeapon(w: WeaponDef, lang: LanguageCode = currentLanguage): WeaponLocale {
  if (lang === 'en') {
    return { name: w.name, description: w.description, bossUnlock: w.bossUnlock };
  }
  return WEAPON_LOCALES[lang]?.[w.id] ?? { name: w.name, description: w.description, bossUnlock: w.bossUnlock };
}

interface UpgradeLocale {
  name: string;
  description: string;
  effectPerRank: string;
}

const UPGRADE_LOCALES: Record<Exclude<LanguageCode, 'en'>, Record<UpgradeId, UpgradeLocale>> = {
  zh: {
    vitality: { name: '生命护板', description: '强化守护者核心，提高最大生命值上限。', effectPerRank: '+1 最大生命' },
    aegis: { name: '圣盾发生器', description: '提升自动恢复护盾上限，缩短充能延迟。', effectPerRank: '+1 最大护盾并加速回复' },
    arcane: { name: '奥术电容器', description: '扩容能量池上限并提升能量碎片回复效率。', effectPerRank: '+35 最大能量' },
    quickstep: { name: '暗影战靴', description: '提高地牢移动速度并缩短专属技能冷却。', effectPerRank: '+6% 移速，-10% 技能冷却' },
    sharpshooter: { name: '符文扳机', description: '全面增强武器基础伤害与暴击触发几率。', effectPerRank: '+10% 伤害，+5% 暴击' },
    scavenger: { name: '灵魂磁石', description: '提高击败敌人时掉落的金币与灵魂宝石数量。', effectPerRank: '+20% 金币与宝石掉落' },
  },
  ja: {
    vitality: { name: '生命の装甲板', description: 'コアを補強し、最大HPを恒久的に引き上げる。', effectPerRank: '最大HP +1' },
    aegis: { name: 'イージスシールド', description: '自動回復シールド上限を増やし回復待機を短縮。', effectPerRank: '最大シールド +1＆回復高速化' },
    arcane: { name: '魔力コンデンサ', description: '最大エネルギーを拡張し回復効率を高める。', effectPerRank: '最大EN +35' },
    quickstep: { name: '影歩みの具足', description: '移動速度を上げ、スキルのクールダウンを短縮。', effectPerRank: '速度 +6%＆CD -10%' },
    sharpshooter: { name: 'ルーン引き金', description: '武器の攻撃力とクリティカル発生率を強化。', effectPerRank: '攻撃 +10%＆会心 +5%' },
    scavenger: { name: 'ソウルマグネット', description: '敵が落とすゴールドとソウルジェム量を増加。', effectPerRank: 'ドロップ量 +20%' },
  },
  ko: {
    vitality: { name: '생명력 장갑판', description: '수호자 코어를 강화해 최대 체력을 늘립니다.', effectPerRank: '최대 HP +1' },
    aegis: { name: '이지스 실드', description: '자동 재생 실드 용량을 늘리고 충전 대기를 단축합니다.', effectPerRank: '최대 실드 +1 및 재생 가속' },
    arcane: { name: '비전 축전기', description: '최대 에너지량을 확장하고 에너지 회복을 강화합니다.', effectPerRank: '최대 EN +35' },
    quickstep: { name: '그림자 경갑', description: '이동 속도를 높이고 스킬 재사용 대기시간을 줄입니다.', effectPerRank: '이동속도 +6%, 쿨타임 -10%' },
    sharpshooter: { name: '룬 방아쇠', description: '무기 피해량과 치명타 확률을 강화합니다.', effectPerRank: '피해 +10%, 치명타 +5%' },
    scavenger: { name: '영혼 자석', description: '적이 떨어뜨리는 골드와 소울 젬 획득량을 늘립니다.', effectPerRank: '골드·젬 드롭 +20%' },
  },
  es: {
    vitality: { name: 'Placas de Vitalidad', description: 'Refuerza tu núcleo con salud máxima adicional.', effectPerRank: '+1 PV Máx.' },
    aegis: { name: 'Escudo Égida', description: 'Aumenta la capacidad del escudo y acorta su recarga.', effectPerRank: '+1 Escudo Máx. y recarga rápida' },
    arcane: { name: 'Condensador Arcano', description: 'Amplía la energía máxima y mejora su recuperación.', effectPerRank: '+35 Energía Máx.' },
    quickstep: { name: 'Grebas Sombrías', description: 'Muévete más rápido y reduce el enfriamiento de habilidad.', effectPerRank: '+6% Vel. y -10% Enfriamiento' },
    sharpshooter: { name: 'Gatillo Rúnico', description: 'Potencia el daño de arma y la probabilidad de crítico.', effectPerRank: '+10% Daño y +5% Crítico' },
    scavenger: { name: 'Imán de Almas', description: 'Aumenta las monedas de oro y Gemas de Alma obtenidas.', effectPerRank: '+20% Oro y Gemas' },
  },
};

export function tUpgrade(u: UpgradeDef, lang: LanguageCode = currentLanguage): UpgradeLocale {
  if (lang === 'en') {
    return { name: u.name, description: u.description, effectPerRank: u.effectPerRank };
  }
  return UPGRADE_LOCALES[lang]?.[u.id] ?? { name: u.name, description: u.description, effectPerRank: u.effectPerRank };
}

interface BiomeLocale {
  name: string;
  unlockHint: string;
  shortcutLabel: string;
}

const BIOME_LOCALES: Record<LanguageCode, Record<BiomeId, BiomeLocale>> = {
  en: {
    catacombs: { name: 'Stone Catacombs', unlockHint: 'Always unlocked', shortcutLabel: 'Stone Catacombs (1-1)' },
    frost: { name: 'Frost Crypt', unlockHint: 'Defeat The Iron Warden (Floor 1-3)', shortcutLabel: 'Frost Crypt (2-1)' },
    citadel: { name: 'Obsidian Citadel', unlockHint: 'Defeat Cryo Archlich (Floor 2-3)', shortcutLabel: 'Obsidian Citadel (3-1)' },
  },
  zh: {
    catacombs: { name: '石砌墓穴', unlockHint: '默认解锁', shortcutLabel: '石砌墓穴 (1-1)' },
    frost: { name: '极寒冰窟', unlockHint: '击败钢铁守望者（1-3 层）', shortcutLabel: '极寒冰窟 (2-1)' },
    citadel: { name: '黑曜堡垒', unlockHint: '击败冰霜大巫妖（2-3 层）', shortcutLabel: '黑曜堡垒 (3-1)' },
  },
  ja: {
    catacombs: { name: '石の地下墓所', unlockHint: '初期解放', shortcutLabel: '石の地下墓所 (1-1)' },
    frost: { name: '氷結の霊廟', unlockHint: '鉄の番人（階層 1-3）を撃破', shortcutLabel: '氷結の霊廟 (2-1)' },
    citadel: { name: '黒曜石の城塞', unlockHint: '氷結のアークリッチ（階層 2-3）を撃破', shortcutLabel: '黒曜石の城塞 (3-1)' },
  },
  ko: {
    catacombs: { name: '석조 카타콤', unlockHint: '기본 해금', shortcutLabel: '석조 카타콤 (1-1)' },
    frost: { name: '서리 납골당', unlockHint: '강철 감시자 처치 (1-3층)', shortcutLabel: '서리 납골당 (2-1)' },
    citadel: { name: '흑요석 성채', unlockHint: '빙결 아크리치 처치 (2-3층)', shortcutLabel: '흑요석 성채 (3-1)' },
  },
  es: {
    catacombs: { name: 'Catacumbas de Piedra', unlockHint: 'Siempre desbloqueado', shortcutLabel: 'Catacumbas de Piedra (1-1)' },
    frost: { name: 'Cripta Glacial', unlockHint: 'Derrota al Guardián de Hierro (Piso 1-3)', shortcutLabel: 'Cripta Glacial (2-1)' },
    citadel: { name: 'Ciudadela Obsidiana', unlockHint: 'Derrota al Archiliche Glacial (Piso 2-3)', shortcutLabel: 'Ciudadela Obsidiana (3-1)' },
  },
};

export function tBiome(biome: BiomeId, lang: LanguageCode = currentLanguage): BiomeLocale {
  return BIOME_LOCALES[lang]?.[biome] ?? BIOME_LOCALES.en[biome];
}

export type BossKey = 'boss_warden' | 'boss_archlich' | 'boss_overlord';

interface BossLocale {
  name: string;
  subtitle: string;
  biomeLine: string;
  reward: string;
}

const BOSS_LOCALES: Record<LanguageCode, Record<BossKey, BossLocale>> = {
  en: {
    boss_warden: {
      name: 'THE IRON WARDEN',
      subtitle: 'Siege Automaton of the Catacombs',
      biomeLine: 'Stone Catacombs · 1-3',
      reward: 'Unlocks Frost Lance & Frost Crypt shortcut',
    },
    boss_archlich: {
      name: 'CRYO ARCHLICH',
      subtitle: 'Sovereign of the Endless Freeze',
      biomeLine: 'Frost Crypt · 2-3',
      reward: 'Unlocks Arc Railgun & Obsidian Citadel shortcut',
    },
    boss_overlord: {
      name: 'CRIMSON OVERLORD',
      subtitle: 'Lord of the Obsidian Throne',
      biomeLine: 'Obsidian Citadel · 3-3',
      reward: 'Unlocks Sunbreaker Staff & Crypt Victory',
    },
  },
  zh: {
    boss_warden: {
      name: '钢铁守望者',
      subtitle: '墓穴攻城机械巨像',
      biomeLine: '石砌墓穴 · 1-3',
      reward: '解锁霜寒长枪与极寒冰窟传送捷径',
    },
    boss_archlich: {
      name: '冰霜大巫妖',
      subtitle: '永冻深渊之主',
      biomeLine: '极寒冰窟 · 2-3',
      reward: '解锁电弧磁轨炮与黑曜堡垒传送捷径',
    },
    boss_overlord: {
      name: '绯红霸主',
      subtitle: '黑曜王座之君',
      biomeLine: '黑曜堡垒 · 3-3',
      reward: '解锁破日法杖并赢得地牢终极胜利',
    },
  },
  ja: {
    boss_warden: {
      name: '鉄の番人',
      subtitle: '地下墓所の攻城自動人形',
      biomeLine: '石の地下墓所 · 1-3',
      reward: 'フロストランス＆氷結の霊廟への近道を解放',
    },
    boss_archlich: {
      name: '氷結のアークリッチ',
      subtitle: '永劫の氷霜を統べる者',
      biomeLine: '氷結の霊廟 · 2-3',
      reward: 'アークレールガン＆黒曜石の城塞への近道を解放',
    },
    boss_overlord: {
      name: '紅蓮の覇王',
      subtitle: '黒曜玉座の支配者',
      biomeLine: '黒曜石の城塞 · 3-3',
      reward: 'サンブレイカーの杖＆地下墓所完全制覇',
    },
  },
  ko: {
    boss_warden: {
      name: '강철 감시자',
      subtitle: '카타콤의 공성 자동인형',
      biomeLine: '석조 카타콤 · 1-3',
      reward: '서리 창 및 서리 납골당 지름길 해금',
    },
    boss_archlich: {
      name: '빙결 아크리치',
      subtitle: '영원한 혹한의 군주',
      biomeLine: '서리 납골당 · 2-3',
      reward: '아크 레일건 및 흑요석 성채 지름길 해금',
    },
    boss_overlord: {
      name: '진홍의 군주',
      subtitle: '흑요석 왕좌의 지배자',
      biomeLine: '흑요석 성채 · 3-3',
      reward: '태양파괴자 지팡이 해금 및 지하묘지 승리',
    },
  },
  es: {
    boss_warden: {
      name: 'EL GUARDIÁN DE HIERRO',
      subtitle: 'Autómata de Asedio de las Catacumbas',
      biomeLine: 'Catacumbas de Piedra · 1-3',
      reward: 'Desbloquea Lanza Glacial y atajo a Cripta Glacial',
    },
    boss_archlich: {
      name: 'ARCHILICHE GLACIAL',
      subtitle: 'Soberano de la Helada Eterna',
      biomeLine: 'Cripta Glacial · 2-3',
      reward: 'Desbloquea Cañón de Riel y atajo a Ciudadela',
    },
    boss_overlord: {
      name: 'SEÑOR CARMESÍ',
      subtitle: 'Señor del Trono de Obsidiana',
      biomeLine: 'Ciudadela Obsidiana · 3-3',
      reward: 'Desbloquea Báculo Rompesol y Victoria',
    },
  },
};

export function tBoss(bossKey: BossKey, lang: LanguageCode = currentLanguage): BossLocale {
  return BOSS_LOCALES[lang]?.[bossKey] ?? BOSS_LOCALES.en[bossKey];
}

export function tBossByName(canonicalName: string, lang: LanguageCode = currentLanguage): BossLocale {
  if (canonicalName === 'THE IRON WARDEN') return tBoss('boss_warden', lang);
  if (canonicalName === 'CRYO ARCHLICH') return tBoss('boss_archlich', lang);
  if (canonicalName === 'CRIMSON OVERLORD') return tBoss('boss_overlord', lang);
  return { name: canonicalName, subtitle: '', biomeLine: '', reward: '' };
}

export function tPropLabel(label: string, lang: LanguageCode = currentLanguage): string {
  const key = `prop.${label}` as TranslationKey;
  if (key in UI_STRINGS.en) {
    return t(key, lang);
  }
  return label;
}

export function tRarity(rarity: string, lang: LanguageCode = currentLanguage): string {
  const key = `rarity.${rarity}` as TranslationKey;
  return key in UI_STRINGS.en ? t(key, lang) : rarity;
}

export function tWeaponKind(kind: string, lang: LanguageCode = currentLanguage): string {
  const key = `kind.${kind}` as TranslationKey;
  return key in UI_STRINGS.en ? t(key, lang) : kind;
}

export function tRoomStatus(status: 'SAFE' | 'DANGER' | 'BOSS', lang: LanguageCode = currentLanguage): string {
  return t(`status.${status}` as TranslationKey, lang);
}

export function useI18n() {
  const [lang, setLangState] = useState<LanguageCode>(() => getLanguage());

  useEffect(() => {
    return subscribeLanguage(() => {
      setLangState(getLanguage());
    });
  }, []);

  return {
    lang,
    setLang: setLanguage,
    cycleLang: cycleLanguage,
    t: (key: TranslationKey) => t(key, lang),
    tf: (key: TranslationKey, vars: Record<string, string | number>) => tf(key, vars, lang),
    tHero: (hero: HeroDef) => tHero(hero, lang),
    tWeapon: (w: WeaponDef) => tWeapon(w, lang),
    tUpgrade: (u: UpgradeDef) => tUpgrade(u, lang),
    tBiome: (b: BiomeId) => tBiome(b, lang),
    tBoss: (k: BossKey) => tBoss(k, lang),
    tBossByName: (name: string) => tBossByName(name, lang),
    tPropLabel: (label: string) => tPropLabel(label, lang),
    tRarity: (rarity: string) => tRarity(rarity, lang),
    tWeaponKind: (kind: string) => tWeaponKind(kind, lang),
    tRoomStatus: (s: 'SAFE' | 'DANGER' | 'BOSS') => tRoomStatus(s, lang),
  };
}
