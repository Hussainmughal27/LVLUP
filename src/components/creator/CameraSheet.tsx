import React, { useEffect, useRef, useState } from 'react';
import { Check, Film, RefreshCw, Square, Upload, X } from 'lucide-react';
import { Portal } from '../ui/Portal';
import {
  MAX_CLIP_MS,
  MAX_FILE_BYTES,
  cameraErrorMessage,
  canRecordVideo,
  formatClipTime,
  pickRecorderMime,
} from '../../utils/media';

export interface CapturedMedia {
  blob: Blob;
  kind: 'video' | 'photo';
  mime: string;
  durationMs: number;
}

interface CameraSheetProps {
  title: string; // e.g. "Bench Press, set 2"
  onSave: (media: CapturedMedia) => Promise<void>;
  onClose: () => void;
}

type Phase = 'live' | 'recording' | 'review';

/**
 * Full-screen camera. Asks for the camera only when it opens (the user tapped
 * the Record button), stops every camera track when it closes, and never
 * saves anything until the user taps Save.
 */
export const CameraSheet: React.FC<CameraSheetProps> = ({ title, onSave, onClose }) => {
  const [phase, setPhase] = useState<Phase>('live');
  const [mode, setMode] = useState<'video' | 'photo'>('video');
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [pending, setPending] = useState<CapturedMedia | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const recordSupported = canRecordVideo();
  const inReview = phase === 'review';

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  // Camera stream: runs while live/recording, off while reviewing a take.
  useEffect(() => {
    if (inReview) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(cameraErrorMessage(null));
      return;
    }
    let cancelled = false;
    setReady(false);
    setError(null);

    const open = async () => {
      const video: MediaTrackConstraints = {
        facingMode: { ideal: facing },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      };
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video, audio: true });
      } catch (first) {
        // Microphone refused or missing: a silent clip is still useful.
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
        } catch {
          if (!cancelled) setError(cameraErrorMessage(first));
          return;
        }
      }
      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const el = videoRef.current;
      if (el) {
        el.srcObject = stream;
        el.muted = true;
        try {
          await el.play();
        } catch {
          // autoplay hiccup: the stream is still attached
        }
      }
      setReady(true);
    };
    void open();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facing, inReview]);

  // Preview URL for the take under review.
  useEffect(() => {
    if (!pending) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(pending.blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pending]);

  // Leaving the screen: stop the recorder (without saving) and the timer.
  useEffect(
    () => () => {
      stopTimer();
      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') {
        rec.onstop = null;
        try {
          rec.stop();
        } catch {
          // already stopped
        }
      }
      stopStream();
    },
    []
  );

  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream || !recordSupported) return;
    const mime = pickRecorderMime();
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(
        stream,
        mime ? { mimeType: mime, videoBitsPerSecond: 1_500_000 } : { videoBitsPerSecond: 1_500_000 }
      );
    } catch {
      setError('This browser cannot record video here. Take a photo or pick a clip from your gallery.');
      return;
    }
    chunksRef.current = [];
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      stopTimer();
      const type = rec.mimeType || mime || 'video/webm';
      const blob = new Blob(chunksRef.current, { type });
      const durationMs = Math.min(Date.now() - startedAtRef.current, MAX_CLIP_MS);
      if (blob.size === 0) {
        setError('Nothing was recorded. Try again.');
        setPhase('live');
        return;
      }
      setPending({ blob, kind: 'video', mime: type, durationMs });
      setPhase('review');
    };
    recorderRef.current = rec;
    startedAtRef.current = Date.now();
    setElapsed(0);
    rec.start(1000);
    setPhase('recording');
    timerRef.current = window.setInterval(() => {
      const ms = Date.now() - startedAtRef.current;
      setElapsed(ms);
      if (ms >= MAX_CLIP_MS && rec.state !== 'inactive') rec.stop();
    }, 200);
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') rec.stop();
  };

  const takePhoto = () => {
    const el = videoRef.current;
    if (!el || !el.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setPending({ blob, kind: 'photo', mime: 'image/jpeg', durationMs: 0 });
        setPhase('review');
      },
      'image/jpeg',
      0.9
    );
  };

  const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      setError('Pick a photo or a video.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('That file is too big (150 MB maximum).');
      return;
    }
    setError(null);
    setPending({
      blob: file,
      kind: isImage ? 'photo' : 'video',
      mime: file.type,
      durationMs: 0,
    });
    setPhase('review');
  };

  const retake = () => {
    setPending(null);
    setError(null);
    setPhase('live');
  };

  const save = async () => {
    if (!pending || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(pending);
      onClose();
    } catch {
      setError('Could not save. Your phone storage may be full. Delete old clips in Profile and try again.');
      setSaving(false);
    }
  };

  const recording = phase === 'recording';

  return (
    <Portal>
<div className="fixed inset-0 z-[60] flex justify-center bg-black">
      <div className="relative flex h-full w-full max-w-[480px] flex-col bg-black text-white">
        {/* Top bar */}
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50"
          >
            <X className="h-5 w-5" />
          </button>
          <p className="min-w-0 flex-1 truncate text-center text-sm font-bold">{title}</p>
          <span
            className={`w-14 rounded-full px-2 py-1 text-center font-mono text-xs font-bold ${
              recording ? 'bg-red-600' : 'bg-black/50'
            }`}
          >
            {formatClipTime(recording ? elapsed : pending?.durationMs ?? 0)}
          </span>
        </div>

        {/* Viewfinder / review */}
        <div className="relative min-h-0 flex-1 bg-black">
          {!inReview && (
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
            />
          )}
          {inReview && pending && previewUrl && (
            pending.kind === 'video' ? (
              <video
                src={previewUrl}
                controls
                playsInline
                className="h-full w-full object-contain"
              />
            ) : (
              <img src={previewUrl} alt="Captured" className="h-full w-full object-contain" />
            )
          )}
          {!inReview && !ready && !error && (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
              Starting camera...
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="absolute inset-x-4 top-20 rounded-2xl bg-red-950/90 px-4 py-3 text-sm leading-snug font-semibold text-red-100"
            >
              {error}
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="bg-black px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {inReview ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={retake}
                disabled={saving}
                className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-white/20 text-base font-bold disabled:opacity-50"
              >
                <RefreshCw className="h-5 w-5" />
                Retake
              </button>
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-accent text-base font-black text-accent-ink disabled:opacity-60"
              >
                <Check className="h-5 w-5 stroke-[3]" />
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {!recording && (
                <div className="mx-auto flex w-fit rounded-full bg-white/10 p-1 text-xs font-bold">
                  {(['video', 'photo'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      disabled={m === 'video' && !recordSupported}
                      className={`min-h-9 rounded-full px-5 capitalize disabled:opacity-40 ${
                        mode === m ? 'bg-white text-black' : 'text-white/80'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-3 items-center">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={recording}
                  aria-label="Pick from gallery"
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/10 disabled:opacity-40"
                >
                  <Upload className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (recording) stopRecording();
                    else if (mode === 'photo' || !recordSupported) takePhoto();
                    else startRecording();
                  }}
                  disabled={!ready}
                  aria-label={
                    recording ? 'Stop recording' : mode === 'photo' ? 'Take photo' : 'Start recording'
                  }
                  className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white disabled:opacity-40"
                >
                  {recording ? (
                    <Square className="h-7 w-7 fill-red-600 text-red-600" />
                  ) : mode === 'photo' || !recordSupported ? (
                    <Film className="h-7 w-7" />
                  ) : (
                    <span className="h-14 w-14 rounded-full bg-red-600" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
                  disabled={recording}
                  aria-label="Switch camera"
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/10 disabled:opacity-40"
                >
                  <RefreshCw className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="video/*,image/*"
          className="hidden"
          onChange={onPickFile}
        />
      </div>
    </div>
    </Portal>
  );
};
