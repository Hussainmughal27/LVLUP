import React, { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, SectionTitle } from '../components/ui/Card';
import { t } from '../i18n';
import { getLocalDateISO, storage } from '../storage';
import { BackupPayload, UserSettings } from '../types/fitness';

interface ProfileProps {
  settings: UserSettings;
  onUpdateStartDate: (date: string) => void;
  onUpdateRestSeconds: (seconds: number) => void;
  onDataRestored: () => Promise<void>;
  onStorageError: () => void;
}

const REST_OPTIONS = [30, 45, 60, 90, 120, 180];

export const Profile: React.FC<ProfileProps> = ({
  settings,
  onUpdateStartDate,
  onUpdateRestSeconds,
  onDataRestored,
  onStorageError,
}) => {
  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    try {
      const payload = await storage.exportAll();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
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
      const parsed = JSON.parse(await file.text()) as unknown;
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
    } catch {
      setPendingImport(null);
      setStatusMessage(t('progress.importInvalid'));
    }
  };

  return (
    <div className="space-y-5 px-4 pt-6 pb-28">
      <h1 className="text-2xl font-black">{t('profile.title')}</h1>

      <Card className="space-y-3">
        <SectionTitle>{t('profile.programTitle')}</SectionTitle>
        <label className="block">
          <span className="text-sm font-bold">{t('profile.startDate')}</span>
          <input
            type="date"
            value={settings.startDate}
            onChange={(e) => {
              if (e.target.value) onUpdateStartDate(e.target.value);
            }}
            className="mt-2 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-sm text-ink focus:border-accent focus:outline-none"
          />
          <span className="mt-1.5 block text-xs text-muted">
            {t('profile.startDateHint')}
          </span>
        </label>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>{t('profile.workoutTitle')}</SectionTitle>
        <p className="text-sm font-bold">{t('progress.restTimerTitle')}</p>
        <div className="grid grid-cols-3 gap-2">
          {REST_OPTIONS.map((sec) => {
            const active = settings.restSeconds === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => onUpdateRestSeconds(sec)}
                className={`min-h-12 rounded-2xl border text-sm font-extrabold ${
                  active
                    ? 'border-accent bg-accent text-accent-ink'
                    : 'border-line bg-bg text-ink active:bg-elevated'
                }`}
              >
                {t('progress.secondsOption', { sec })}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted">{t('profile.restHint')}</p>
      </Card>

      <Card className="space-y-3">
        <div>
          <SectionTitle>{t('progress.backupTitle')}</SectionTitle>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {t('progress.backupDescription')}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Button onClick={handleExport}>
            <Download className="h-4 w-4" />
            {t('progress.exportBtn')}
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 text-accent" />
            {t('progress.importBtn')}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        {statusMessage && (
          <p className="text-xs font-semibold text-accent">{statusMessage}</p>
        )}
      </Card>

      <Card className="space-y-2">
        <SectionTitle>{t('profile.aboutTitle')}</SectionTitle>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">{t('profile.version')}</span>
          <span className="font-bold">{t('profile.versionValue')}</span>
        </div>
        <p className="text-xs leading-relaxed text-muted">{t('profile.credit')}</p>
      </Card>

      {pendingImport && (
        <div
          className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs"
          onClick={() => setPendingImport(null)}
        >
          <div
            className="anim-pop w-full max-w-[350px] rounded-3xl border border-line bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-black">{t('progress.importBtn')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {t('progress.importConfirm', { count: pendingImport.sessions.length })}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={() => setPendingImport(null)}>
                {t('player.cancel')}
              </Button>
              <Button onClick={confirmImport}>{t('progress.importBtn')}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
