import { useCallback, useEffect, useState } from 'react';
import AdminConfigPage from '@/pages/admin/AdminConfigPage';
import { getCurrentUser } from '@/api/auth';
import { listClasses } from '@/api/classes';
import {
  getSystemConfig,
  probeSystemHealth,
  saveSystemConfig,
  type FlagScopeClass,
  type SaveConfigInput,
  type SystemConfig,
} from '@/api/config';
import { apiErrorMessage } from '@/lib/errors';

/**
 * Nối `SCR-AD-03` với backend — `FC.LMSC.CHH`.
 *
 * Trang gom mọi ô đã sửa thành MỘT `SaveConfigInput`; chỗ này chỉ gửi đi một
 * lần và thay cấu hình bằng bản máy chủ trả về (`result.config`).
 */
export default function AdminConfigRoute() {
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [classes, setClasses] = useState<FlagScopeClass[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [cfg, cls] = await Promise.all([getSystemConfig(), listClasses()]);
      setConfig(cfg);
      setClasses(
        cls
          .filter((c) => c.status === 'active')
          .map((c) => ({ id: c.id, classCode: c.classCode, name: c.name, semesterCode: c.semesterCode })),
      );
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 p-8">
        <p role="alert" className="text-sm text-hust-error">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void reload()}
          className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
        >
          Thử lại
        </button>
      </div>
    );
  }

  if (!config) return <p className="p-8 text-sm text-hust-secondary">Đang tải cấu hình hệ thống…</p>;

  return (
    <AdminConfigPage
      config={config}
      classOptions={classes}
      adminName={getCurrentUser()?.fullName}
      onProbe={probeSystemHealth}
      onSave={async (input: SaveConfigInput) => {
        const res = await saveSystemConfig(input);
        setConfig(res.config);
        return { message: res.message, changedKeys: res.changedKeys };
      }}
    />
  );
}
