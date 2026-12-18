import { RELICS } from '../src/game/build/relics';
import { PERKS } from '../src/game/build/perks';
import type { BuildHookKey, BuildModifier, BuildTrigger } from '../src/game/build/types';
import { writeFileSync } from 'node:fs';

const HOOK_MOUNT: Record<BuildHookKey, string> = {
  on_crit: 'damageEnemy 直击结算（弹丸 isCrit）',
  on_hit: 'updateProjectiles 直击段',
  on_kill: 'killEnemy',
  on_shield_break: 'damagePlayer 盾吸收段',
  on_skill_cast: 'triggerSkill',
  on_fatal: 'damagePlayer hp≤0 分支',
  on_room_clear: 'updateRoomTriggers cleared 段',
  on_floor_enter: 'loadDungeonFloor（floor:entered）',
  on_player_damaged: 'damagePlayer（computeThorns）',
  pet_attack: 'updatePet',
};

function fmtVal(v: number): string {
  if (Math.abs(v) < 1) return (v > 0 ? '+' : '') + Math.round(v * 100) + '%';
  return (v > 0 ? '+' : '') + v;
}

function modsLine(ms: BuildModifier[]): string {
  return ms
    .map((x) => `${x.stat} ${fmtVal(x.value)}${x.cond ? `（${x.cond}）` : ''}`)
    .join('；');
}

function trigLine(ts: BuildTrigger[]): string {
  return ts
    .map((t) => {
      const params = Object.entries(t.params)
        .map(([k, v]) => `${k}=${v}`)
        .join(',');
      return `${t.effect}(${params}) → ${HOOK_MOUNT[t.hook]}`;
    })
    .join('；');
}

const rows: string[] = [];
for (const r of RELICS) {
  const parts: string[] = [];
  if (r.modifiers) parts.push('mods: ' + modsLine(r.modifiers));
  if (r.triggers) parts.push('trig: ' + trigLine(r.triggers));
  rows.push(`| \`${r.id}\` | ${r.name.zh} / ${r.name.en} | 遗物·${r.rarity} | ${r.desc.zh} | ${parts.join('<br>')} |`);
}
for (const p of PERKS) {
  const parts: string[] = [];
  if (p.modifiers) parts.push('mods: ' + modsLine(p.modifiers));
  if (p.triggers) parts.push('trig: ' + trigLine(p.triggers));
  rows.push(`| \`${p.id}\` | ${p.name.zh} / ${p.name.en} | 天赋·可叠${p.maxStacks} | ${p.desc.zh} | ${parts.join('<br>')} |`);
}

const header = `# IRONCRYPT — M2 遗物 / 天赋 60 条校准表（work1 交付，随数据层自动对齐）

> 2026-12-18 · 本表为 \`docs/M2_BUILD_ARCHITECTURE_DRAFT.md\` §3.3 与 \`docs/M2_RELICS_AND_PERKS.md\` v1.2 引用的**逐条落地清单**。
> 生成方式：直接从 \`src/game/build/relics.ts\` / \`perks.ts\` 数据层导出（id / 数值与代码一一对应，防文档漂移）。
> 已拍板基线（bigger）：**暴击倍率 ×1.85**（非草案 ×1.75）· **Boss HP 520/700/900**（不参与层数缩放，M2 引擎侧待同步上调）· **精准 8 次三选一**（换层 1-2/1-3/2-2/2-3/3-2/3-3 + Boss 1-3/2-3，终战不弹）· **减伤 ≤50%** · **CD ≤55%** · **暴击溢出 >100% 按 ×0.005/点折算暴击伤害** · **反伤单次 ≤ maxShield×30** · **maxEnergy 绝对 +25**（非 +25%乘区）· **magnet_core 商店折扣挂 M3**（M2 先落地金币/宝石 +25%）。

## 引擎挂载点总览

| Hook | 引擎位置 |
|---|---|
| on_crit | damageEnemy 直击结算（弹丸 isCrit → 溅射/弹射/回能/节奏） |
| on_hit | updateProjectiles 直击段（涂层/爆裂；弹射/弹反/抗性为 stats 布尔） |
| on_kill | killEnemy（冻结扩散/冰爆/毒扩散/毒雾/回能/回血） |
| on_shield_break | damagePlayer 盾吸收段（冲击波；aegis_gate 溢出拦截） |
| on_skill_cast | triggerSkill（魂火/回响/幻影） |
| on_fatal | damagePlayer hp≤0：应急护盾 → 不死鸟余烬 → 真死亡 |
| on_room_clear | updateRoomTriggers cleared 段（field_repair 每 2 战斗房 1HP） |
| on_floor_enter | loadDungeonFloor（罗盘揭示/磁力吸附） |
| on_player_damaged | damagePlayer（荆棘反伤 computeThorns，≤ maxShield×30） |
| pet_attack | updatePet（猫铃攻速 ×1.2 / 发条随从 3s 追踪弹） |
| modifiers | computeRunStats(meta, build.stats)（data.ts，M2 新增派生层） |

## 30 遗物 × 30 天赋逐条落地值

| id | 名称 | 类别 | 机制（zh） | 落地数值 → 挂载 |
|---|---|---|---|---|
`;

writeFileSync('docs/M2_CALIBRATION_TABLE.md', header + rows.join('\n') + '\n');
console.log('rows:', rows.length);
