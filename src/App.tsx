import { useCallback, useEffect, useRef, useState } from 'react';
import { ExerciseDetailSheet } from './components/ExerciseDetailSheet';
import { TAB_PATHS, TabBar } from './components/TabBar';
import { t } from './i18n';
import { navigate, useRoute } from './router';
import { Exercises } from './screens/Exercises';
import { FinishSummary } from './screens/FinishSummary';
import { Home } from './screens/Home';
import { ProfileInput, Welcome } from './screens/Welcome';
import { Plan } from './screens/Plan';
import { Profile } from './screens/Profile';
import { Progress } from './screens/Progress';
import { WorkoutPlayer } from './screens/WorkoutPlayer';
import {
  generateId,
  getLocalDateISO,
  getNextMondayISO,
  normalizeSettings,
  storage,
} from './storage';
import {
  Exercise,
  ExerciseLog,
  SetLog,
  UserSettings,
  WorkoutSession,
} from './types/fitness';
import {
  getExerciseById,
  getExerciseLoadType,
  deloadWeightKg,
  getProgramProgress,
  getSessionPlan,
  isDeloadWeek,
  getTodayWeekdayKey,
  parseRepTarget,
  PLAN,
} from './utils/planHelpers';

export function App() {
  const path = useRoute();

  const [settings, setSettings] = useState<UserSettings>(() =>
    normalizeSettings({ startDate: getNextMondayISO() })
  );
  const [ready, setReady] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [inProgressSession, setInProgressSession] = useState<
    WorkoutSession | undefined
  >(undefined);
  const [activePlayerSession, setActivePlayerSession] =
    useState<WorkoutSession | null>(null);
  const [summarySession, setSummarySession] = useState<WorkoutSession | null>(null);
  const [storageError, setStorageError] = useState<boolean>(false);

  // Synchronous mirrors of "is there a session to show", so route guards
  // never race against React state updates.
  const hasPlayerRef = useRef(false);
  const hasSummaryRef = useRef(false);
  const startingRef = useRef(false);
  const prevPathRef = useRef(path);

  const handleStorageError = useCallback(() => setStorageError(true), []);

  const refreshState = useCallback(async () => {
    try {
      const [loadedSettings, inProg, recent] = await Promise.all([
        storage.getSettings(),
        storage.getInProgressSession(),
        storage.listSessions(60),
      ]);
      setSettings(loadedSettings);
      setInProgressSession(inProg);
      setSessions(recent);
    } catch {
      setStorageError(true);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
    void refreshState();
  }, [refreshState]);

  // Route guards + cleanup when leaving the player / summary screens
  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = path;

    if (prev === '/workout' && path !== '/workout') {
      hasPlayerRef.current = false;
      setActivePlayerSession(null);
      void refreshState();
    }
    if (prev === '/summary' && path !== '/summary') {
      hasSummaryRef.current = false;
      setSummarySession(null);
      void refreshState();
    }
    if (path === '/workout' && !hasPlayerRef.current) {
      navigate('/', { replace: true });
    }
    if (path === '/summary' && !hasSummaryRef.current) {
      navigate('/', { replace: true });
    }
  }, [path, refreshState]);

  // First launch (or after a reset): send the user through the welcome flow
  useEffect(() => {
    if (!ready) return;
    if (!settings.onboarded && path !== '/welcome') {
      navigate('/welcome', { replace: true });
    } else if (settings.onboarded && path === '/welcome') {
      navigate('/', { replace: true });
    }
  }, [ready, settings.onboarded, path]);

  const saveSettings = async (updated: UserSettings) => {
    setSettings(updated);
    try {
      await storage.saveSettings(updated);
    } catch {
      setStorageError(true);
    }
  };

  const handleOnboardingComplete = async (profile: ProfileInput) => {
    await saveSettings({ ...settings, ...profile, onboarded: true });
    navigate('/', { replace: true });
  };

  const handleResetAll = async () => {
    try {
      await storage.clearAll();
    } catch {
      setStorageError(true);
    }
    await refreshState();
  };

  const openPlayer = (session: WorkoutSession) => {
    hasPlayerRef.current = true;
    setActivePlayerSession(session);
    navigate('/workout');
  };

  const handleStartWorkout = async (overrideSessionKey?: string) => {
    if (inProgressSession) {
      openPlayer(inProgressSession);
      return;
    }
    if (startingRef.current) return;

    const today = new Date();
    const sessionKey =
      overrideSessionKey ?? PLAN.week_template[getTodayWeekdayKey(today)];
    if (!sessionKey || sessionKey === 'rest' || !PLAN.days[sessionKey]) return;

    startingRef.current = true;
    try {
      const { weekNumber } = getProgramProgress(settings.startDate, today);
      const planned = getSessionPlan(sessionKey, weekNumber);
      const deload = isDeloadWeek(weekNumber);

      const exercises: ExerciseLog[] = await Promise.all(
        planned.map(async (item) => {
          const lastSets = await storage.getLastPerformance(item.exerciseId);
          const target = parseRepTarget(item.reps);
          const meta = getExerciseById(item.exerciseId);
          const sets: SetLog[] = Array.from({ length: item.sets }, (_, idx) => {
            const ref = lastSets?.[idx] ?? lastSets?.[lastSets.length - 1];
            return {
              weightKg:
                deload && getExerciseLoadType(meta) === 'weight'
                  ? deloadWeightKg(ref?.weightKg ?? 0)
                  : (ref?.weightKg ?? 0),
              reps: ref?.reps ?? (target.isTime ? target.min : target.max),
              done: false,
            };
          });
          return {
            exerciseId: item.exerciseId,
            targetSets: item.sets,
            targetReps: item.reps,
            sets,
            name: meta?.name,
            muscle: meta?.muscle,
            loadType: getExerciseLoadType(meta),
          };
        })
      );

      const newSession: WorkoutSession = {
        id: generateId(),
        date: getLocalDateISO(today),
        sessionKey,
        weekNumber,
        status: 'in_progress',
        startedAt: Date.now(),
        exercises,
      };

      await storage.saveSession(newSession);
      setInProgressSession(newSession);
      openPlayer(newSession);
    } catch {
      setStorageError(true);
    } finally {
      startingRef.current = false;
    }
  };

  const isTab = TAB_PATHS.includes(path);

  if (!ready) {
    return <div className="min-h-dvh bg-bg" />;
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-bg pt-[env(safe-area-inset-top)] text-ink shadow-2xl">
      {storageError && (
        <div className="bg-danger/20 px-4 py-2 text-center text-xs font-semibold text-danger">
          {t('errors.storage')}
        </div>
      )}

      {path === '/welcome' ? (
        <Welcome initial={settings} onComplete={handleOnboardingComplete} />
      ) : path === '/workout' ? (
        activePlayerSession && (
          <WorkoutPlayer
            key={activePlayerSession.id}
            initialSession={activePlayerSession}
            restSeconds={settings.restSeconds}
            tone={settings.tone}
            displayName={settings.displayName}
            weightUnit={settings.weightUnit}
            onOpenExerciseDetail={setSelectedExercise}
            onCompleteSession={(completed) => {
              hasSummaryRef.current = true;
              setSummarySession(completed);
              navigate('/summary', { replace: true });
            }}
            onExitToToday={() => navigate('/', { replace: true })}
            onStorageError={handleStorageError}
          />
        )
      ) : path === '/summary' ? (
        summarySession && (
          <FinishSummary
            session={summarySession}
            tone={settings.tone}
            displayName={settings.displayName}
            weightUnit={settings.weightUnit}
            onBackToToday={() => navigate('/', { replace: true })}
          />
        )
      ) : (
        <>
          <main key={path} className="anim-page">
            {path === '/' && (
              <Home
                settings={settings}
                sessions={sessions}
                inProgressSession={inProgressSession}
                onStartWorkout={handleStartWorkout}
                onUpdateSettings={(patch) => void saveSettings({ ...settings, ...patch })}
              />
            )}
            {path === '/plan' && (
              <Plan settings={settings} onSelectExercise={setSelectedExercise} />
            )}
            {path === '/exercises' && (
              <Exercises onSelectExercise={setSelectedExercise} />
            )}
            {path === '/progress' && (
              <Progress
                weightUnit={settings.weightUnit}
                onStorageError={handleStorageError}
              />
            )}
            {path === '/profile' && (
              <Profile
                settings={settings}
                onUpdateStartDate={(d) => saveSettings({ ...settings, startDate: d })}
                onUpdateRestSeconds={(s) =>
                  saveSettings({ ...settings, restSeconds: s })
                }
                onUpdateProfile={(patch) => saveSettings({ ...settings, ...patch })}
                onResetAll={handleResetAll}
                onDataRestored={refreshState}
                onStorageError={handleStorageError}
              />
            )}
          </main>
          {isTab && <TabBar current={path} />}
        </>
      )}

      <ExerciseDetailSheet
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />
    </div>
  );
}

export default App;
