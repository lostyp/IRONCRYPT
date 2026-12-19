/**
 * IRONCRYPT — SaveTransferSection (M5-A).
 *
 * 一键存档导出 / 导入（暂停菜单 + 标题屏幕共用）：
 *   - 导出：`exportSaveJson()` → 尽力复制到剪贴板 + 下载 `.json` 备份文件；
 *   - 导入：`.json` 文件 → `importSaveJson()`（v4 schema 校验 + 全量钳制），
 *     合法即走 App 标准 meta 提交路径即时生效；非法给明确错误提示。
 * 面向玩家备份与后续 QA 测试（Steam Cloud 文件层同构）。
 */

import { useRef, useState } from 'react';
import { audio } from '../game/audio';
import { useI18n } from '../game/i18n';
import { exportSaveJson, importSaveJson } from '../game/storage/saveStore';
import type { MetaProgress } from '../game/types';

interface SaveTransferSectionProps {
  meta: MetaProgress;
  /** App 标准 meta 提交路径（setMeta + save + engine.updateMeta）。 */
  onImportSave(next: MetaProgress): void;
}

export function SaveTransferSection({ meta, onImportSave }: SaveTransferSectionProps) {
  const { t } = useI18n();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const downloadBackup = (json: string) => {
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ironcrypt-save-v${meta.schemaVersion}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // download blocked (headless/SSR) — clipboard path already tried
    }
  };

  const handleExport = async () => {
    const json = exportSaveJson(meta);
    let copied = false;
    try {
      await navigator.clipboard.writeText(json);
      copied = true;
    } catch {
      copied = false; // clipboard blocked (permissions/headless) — file still downloads
    }
    downloadBackup(json);
    setMsg({ ok: true, text: copied ? t('save.okCopied') : t('save.okExported') });
  };

  const handleImportFile = async (file: File) => {
    let raw = '';
    try {
      raw = await file.text();
    } catch {
      setMsg({ ok: false, text: t('save.errInvalid') });
      return;
    }
    const res = importSaveJson(raw);
    if (res.ok) {
      onImportSave(res.meta);
      setMsg({ ok: true, text: t('save.okImported') });
    } else {
      setMsg({
        ok: false,
        text: res.reason === 'wrong_schema' ? t('save.errSchema') : t('save.errInvalid'),
      });
    }
  };

  return (
    <div className="w-full flex flex-col gap-1.5">
      <span className="text-[9px] font-pixel-display text-[#cbd5e1] text-center tracking-wider">
        {t('save.title')}
      </span>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleExport}
          className="pixel-btn py-2 text-[9px] font-pixel-display cursor-pointer bg-[#233447] hover:bg-[#2d4761] text-[#7dd3fc]"
        >
          {t('save.export')}
        </button>
        <button
          type="button"
          onClick={() => {
            audio.uiClick();
            fileRef.current?.click();
          }}
          className="pixel-btn py-2 text-[9px] font-pixel-display cursor-pointer bg-[#2c2418] hover:bg-[#3a2f1e] text-[#e2c9a0]"
        >
          {t('save.import')}
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImportFile(f);
          e.target.value = '';
        }}
      />
      {msg && (
        <p
          className={`text-[9px] font-pixel-ui text-center leading-snug ${
            msg.ok ? 'text-[#4ade80]' : 'text-[#fca5a5]'
          }`}
          role="status"
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}

