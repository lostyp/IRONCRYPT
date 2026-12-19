/**
 * IRONCRYPT — storage abstraction (M1 architecture contract, bigger).
 *
 * Web build uses localStorage; the future Steam (M5) build swaps in a
 * file-based provider (Steam Cloud) without touching call sites.
 *
 * V1-E hardening (Steam Cloud 磁盘存档前置):
 *   - `.bak` mirror channel: every meta write also mirrors to `<key>.bak`,
 *     and a corrupt/unreadable main file automatically falls back to the
 *     mirror (then best-effort self-heals the main key).
 *   - Pure save transfer helpers `exportSaveJson()` / `importSaveJson()`
 *     with strict v4 schema validation + full meta clamping, for future
 *     Steam Cloud sync / manual save import-export.
 */

import {
  DEFAULT_META,
  SCHEMA_VERSION,
  normalizeMetaProgress,
} from '../data';
import type { MetaProgress } from '../types';

export interface StorageProvider {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

class WebStorageProvider implements StorageProvider {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null; // private mode / quota / SSR
    }
  }

  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors
    }
  }

  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
}

let activeProvider: StorageProvider =
  typeof window !== 'undefined' && window.localStorage
    ? new WebStorageProvider()
    : /* SSR / tests fallback */ createMemoryProvider();

function createMemoryProvider(): StorageProvider {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

export function setStorageProvider(provider: StorageProvider): void {
  activeProvider = provider;
}

export function getStorageProvider(): StorageProvider {
  return activeProvider;
}

export const storage: StorageProvider = {
  getItem: (k) => activeProvider.getItem(k),
  setItem: (k, v) => activeProvider.setItem(k, v),
  removeItem: (k) => activeProvider.removeItem(k),
};

/* ------------------------------------------------------------------ */
/* V1-E: `.bak` mirror channel (main corrupt → auto fallback)          */
/* ------------------------------------------------------------------ */

/** 镜像档后缀（`<key>.bak`；Steam Cloud 文件层同构）。 */
export const BACKUP_SUFFIX = '.bak';

/**
 * 写主档并镜像写入 `<key>.bak`（尽力而为：镜像失败不影响主档结果，
 * 主档本身写失败时 provider 层已吞掉配额错误）。
 */
export function saveJsonWithBackup(
  provider: StorageProvider,
  key: string,
  value: string,
): void {
  provider.setItem(key, value);
  try {
    provider.setItem(key + BACKUP_SUFFIX, value);
  } catch {
    // mirror is best-effort; main write already succeeded
  }
}

/** 单键安全 JSON 读取：不存在 / 空串 / 非对象 JSON 一律视为无效。 */
function readJsonKey(provider: StorageProvider, key: string): Record<string, unknown> | null {
  let raw: string | null = null;
  try {
    raw = provider.getItem(key);
  } catch {
    return null;
  }
  if (raw === null || raw === '') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null; // torn / corrupt write → caller falls back to mirror
  }
}

/**
 * 读主档，损坏/缺失时自动回退 `<key>.bak`；回退成功后尽力自愈主档
 * （把镜像内容写回主键，下一次读取直接走主档）。
 * 两个键都无效时返回 null（调用方落回默认档）。
 */
export function loadJsonWithBackup(
  provider: StorageProvider,
  key: string,
): Record<string, unknown> | null {
  const main = readJsonKey(provider, key);
  if (main) return main;
  const backup = readJsonKey(provider, key + BACKUP_SUFFIX);
  if (!backup) return null;
  try {
    provider.setItem(key, JSON.stringify(backup)); // best-effort self-heal
  } catch {
    // ignore heal failures — caller still got the recovered data
  }
  return backup;
}

/* ------------------------------------------------------------------ */
/* V1-E: 纯存档导出/导入（v4 校验钳制；Steam Cloud / 手动迁移前置）      */
/* ------------------------------------------------------------------ */

export type SaveImportResult =
  | { ok: true; meta: MetaProgress }
  | { ok: false; reason: 'invalid_json' | 'not_an_object' | 'wrong_schema'; meta: MetaProgress };

/** 规范 v4 存档 JSON：meta 全量展开 + schemaVersion 戳记。 */
export function exportSaveJson(meta: MetaProgress): string {
  return JSON.stringify({ ...meta, schemaVersion: SCHEMA_VERSION });
}

/**
 * 解析导入一份存档 JSON：
 *   - 非 JSON / 非对象 / schemaVersion ≠ 4 → 拒绝（reason 说明，meta 为默认档）；
 *   - 合法 v4 → 走与 loadMetaProgress 相同的全量钳制管线
 *     （垃圾字段/越界值全部收敛到安全默认，绝不 crash）。
 * 纯函数：不触碰任何 provider。
 */
export function importSaveJson(raw: string): SaveImportResult {
  const fallback = () => structuredClone(DEFAULT_META);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'invalid_json', meta: fallback() };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, reason: 'not_an_object', meta: fallback() };
  }
  const schema = (parsed as { schemaVersion?: unknown }).schemaVersion;
  if (schema !== SCHEMA_VERSION) {
    return { ok: false, reason: 'wrong_schema', meta: fallback() };
  }
  return { ok: true, meta: normalizeMetaProgress(parsed as Partial<MetaProgress>) };
}
