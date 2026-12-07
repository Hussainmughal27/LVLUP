import React, { useCallback, useEffect, useState } from 'react';
import { Card, SectionTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { storage } from '../../storage';
import { formatBytes } from '../../utils/media';

/** Profile card: how many clips are on the device, and a way to clear them. */
export const ClipStorageCard: React.FC = () => {
  const [count, setCount] = useState(0);
  const [bytes, setBytes] = useState(0);
  const [quota, setQuota] = useState<{ used: number; total: number } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await storage.listMedia();
      setCount(list.length);
      setBytes(list.reduce((sum, c) => sum + c.sizeBytes, 0));
    } catch {
      // card just shows zero
    }
    try {
      const est = await navigator.storage?.estimate?.();
      if (est?.quota) setQuota({ used: est.usage ?? 0, total: est.quota });
    } catch {
      // not supported
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const clearAll = async () => {
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setBusy(true);
    try {
      await storage.deleteAllMedia();
    } finally {
      setBusy(false);
      setConfirm(false);
      void load();
    }
  };

  return (
    <Card className="space-y-3">
      <SectionTitle>Workout clips</SectionTitle>
      <p className="text-sm leading-snug text-muted">
        {count === 0
          ? 'No clips yet. Tap Record during a set to film it.'
          : `${count} ${count === 1 ? 'clip' : 'clips'} on this device, ${formatBytes(bytes)}.`}{' '}
        Clips stay on your phone and are not part of the JSON backup.
      </p>
      {quota && (
        <p className="font-mono text-xs text-muted">
          App storage used: {formatBytes(quota.used)} of {formatBytes(quota.total)}
        </p>
      )}
      {count > 0 && (
        <Button variant="secondary" full disabled={busy} onClick={() => void clearAll()}>
          {confirm ? 'Tap again to delete all clips' : 'Delete all clips'}
        </Button>
      )}
    </Card>
  );
};
