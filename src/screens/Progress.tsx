import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { t } from '../i18n';
import { getLocalDateISO, storage } from '../storage';
import {
  BackupPayload,
  UserSettings,
  WorkoutSession,
} from '../types/fitness';
import {
  computeSessionVolumeKg,
  countDoneSets,
  formatShortDate,
} from '../utils/planHelpers';

interface ProgressProps {
  settings: UserSettings;
  onUpdateRestSeconds: (seconds: number) => void;
  onDataRestored: () => Promise<void>;
  onStorageError: () => void;
}

const REST_OPTIONS = [60, 90, 120, 180];

export const Progress: React.FC<ProgressProps> = ({
  settings,
  onUpdateRestSeconds,
  onDataRestored,
  onStorageError,
}) => {
  const [recentSessions, setRecentSessions] = useState<WorkoutSession[]>([]);
  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadRecent = async () => {
    try {
      const all = await storage.listSessions();
      const completed = all
        .filter((s) => s.status === 'completed')
        .slice(0, 10);
      setRecentSessions(completed);
    } catch {
      onStorageError();
    }
  };

  useEffect(() => {
    void loadRecent();
  }, []);

  const handleExport = async () => {
    try {
      const payload = await storage.exportAll();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lvlup-backup-${getLocalDateISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      onStorageError();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        (parsed as BackupPayload).version !== 1 ||
        !Array.isArray((parsed as BackupPayload).sessions)
      ) {
        setStatusMessage(t('progress.importInvalid'));
        return;
      }
      setStatusMessage(null);
      setPendingImport(parsed as BackupPayload);
    } catch {
      setStatusMessage(t('progress.importInvalid'));
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    try {
      await storage.importAll(pendingImport);
      setPendingImport(null);
      setStatusMessage(t('progress.importSuccess'));
      await onDataRestored();
      await loadRecent();
    } catch {
      setPendingImport(null);
      setStatusMessage(t('progress.importInvalid'));
    }
  };

  return (
    <div className="space-y-6 px-4 pt-4 pb-28">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-[#F2F2F5]">
          {t('progress.title')}
        </h1>
        <span className="rounded-lg border border-[#272733] bg-[#16161D] px-2.5 py-1 text-[11px] font-semibold text-[#8E8E9E]">
          {t('progress.phase4Note')}
        </span>
      </div>

      {/* Recent Workouts */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
          {t('progress.recentWorkoutsTitle')}
        </h2>

        {recentSessions.length === 0 ? (
          <div className="rounded-2xl border border-[#272733] bg-[#16161D] p-4 text-sm text-[#8E8E9E]">
            {t('progress.noWorkouts')}
          </div>
        ) : (
          <div className="space-y-2">
            {recentSessions.map((s) => {
              const doneSets = countDoneSets(s).done;
              const volume = computeSessionVolumeKg(s);
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-2xl border border-[#272733] bg-[#16161D] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-extrabold text-[#F2F2F5]">
                      {t(`sessions.${s.sessionKey}`)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8E8E9E]">
                      {formatShortDate(s.date)} •{' '}
                      {t('progress.setsLabel', { count: doneSets })}
                    </p>
                  </div>

                  <span className="rounded-xl bg-[#0B0B0F] px-3 py-1.5 font-mono text-xs font-extrabold text-[#C6FF3D]">
                    {volume} kg
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Rest Timer Default Chips */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
          {t('progress.restTimerTitle')}
        </h2>

        <div className="grid grid-cols-4 gap-2">
          {REST_OPTIONS.map((sec) => {
            const isActive = settings.restSeconds === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => onUpdateRestSeconds(sec)}
                className={`min-h-[48px] rounded-2xl border text-xs font-extrabold transition-colors ${
                  isActive
                    ? 'border-[#C6FF3D] bg-[#C6FF3D] text-[#0B0B0F]'
                    : 'border-[#272733] bg-[#16161D] text-[#F2F2F5] active:bg-[#1E1E28]'
                }`}
              >
                {t('progress.secondsOption', { sec })}
              </button>
            );
          })}
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="space-y-3 rounded-2xl border border-[#272733] bg-[#16161D] p-4">
        <div>
          <h2 className="text-sm font-extrabold text-[#F2F2F5]">
            {t('progress.backupTitle')}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#8E8E9E]">
            {t('progress.backupDescription')}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#C6FF3D] px-3 text-xs font-black text-[#0B0B0F] active:opacity-90"
          >
            <Download className="h-4 w-4" />
            <span>{t('progress.exportBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#272733] bg-[#0B0B0F] px-3 text-xs font-bold text-[#F2F2F5] active:bg-[#1E1E28]"
          >
            <Upload className="h-4 w-4 text-[#C6FF3D]" />
            <span>{t('progress.importBtn')}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {statusMessage && (
          <p className="text-xs font-semibold text-[#C6FF3D]">{statusMessage}</p>
        )}
      </section>

      {/* Import Confirm Dialog */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs"
          onClick={() => setPendingImport(null)}
        >
          <div
            className="w-full max-w-[350px] rounded-3xl border border-[#272733] bg-[#16161D] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-black text-[#F2F2F5]">
              {t('progress.importBtn')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8E8E9E]">
              {t('progress.importConfirm', {
                count: pendingImport.sessions.length,
              })}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="min-h-[48px] rounded-2xl border border-[#272733] bg-[#0B0B0F] text-sm font-bold text-[#F2F2F5]"
              >
                {t('player.cancel')}
              </button>
              <button
                type="button"
                onClick={confirmImport}
                className="min-h-[48px] rounded-2xl bg-[#C6FF3D] text-sm font-black text-[#0B0B0F]"
              >
                {t('progress.importBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};