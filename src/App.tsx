import { useCallback, useEffect, useState } from 'react';
import { ExerciseDetailSheet } from './components/ExerciseDetailSheet';
import { Header } from './components/Header';
import { TabBar } from './components/TabBar';
import { t } from './i18n';
import { Exercises } from './screens/Exercises';
import { FinishSummary } from './screens/FinishSummary';
import { Plan } from './screens/Plan';
import { Progress } from './screens/Progress';
import { Today } from './screens/Today';
import { WorkoutPlayer } from './screens/WorkoutPlayer';
import {
  generateId,
  getLocalDateISO,
  getNextMondayISO,
  storage,
} from './storage';
import {
  Exercise,
  ExerciseLog,
  SetLog,
  TabId,
  UserSettings,
  WorkoutSession,
} from './types/fitness';
import {
  getProgramProgress,
  getTodayWeekdayKey,
  parseRepTarget,
  PLAN,
} from './utils/planHelpers';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [settings, setSettings] = useState<UserSettings>({
    startDate: getNextMondayISO(),
    locale: 'en',
    restSeconds: 90,
  });
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null
  );
  const [inProgressSession, setInProgressSession] = useState<
    WorkoutSession | undefined
  >(undefined);
  const [todayCompletedSession, setTodayCompletedSession] = useState<
    WorkoutSession | undefined
  >(undefined);
  const [activePlayerSession, setActivePlayerSession] =
    useState<WorkoutSession | null>(null);
  const [summarySession, setSummarySession] = useState<WorkoutSession | null>(
    null
  );
  const [storageError, setStorageError] = useState<boolean>(false);

  const handleStorageError = useCallback(() => setStorageError(true), []);

  const refreshState = useCallback(async () => {
    try {
      const [loadedSettings, inProg, recent] = await Promise.all([
        storage.getSettings(),
        storage.getInProgressSession(),
        storage.listSessions(15),
      ]);
      setSettings(loadedSettings);
      setInProgressSession(inProg);

      const todayISO = getLocalDateISO();
      const completedToday = recent.find(
        (s) => s.status === 'completed' && s.date === todayISO
      );
      setTodayCompletedSession(completedToday);
    } catch {
      setStorageError(true);
    }
  }, []);

  useEffect(() => {
    navigator.storage?.persist?.().catch(() => { });
    void refreshState();
  }, [refreshState]);

  const handleUpdateStartDate = async (newDate: string) => {
    const updated: UserSettings = { ...settings, startDate: newDate };
    setSettings(updated);
    try {
      await storage.saveSettings(updated);
    } catch {
      setStorageError(true);
    }
  };

  const handleUpdateRestSeconds = async (seconds: number) => {
    const updated: UserSettings = { ...settings, restSeconds: seconds };
    setSettings(updated);
    try {
      await storage.saveSettings(updated);
    } catch {
      setStorageError(true);
    }
  };

  const handleStartOrResumeWorkout = async () => {
    if (inProgressSession) {
      setActivePlayerSession(inProgressSession);
      return;
    }

    const today = new Date();
    const weekdayKey = getTodayWeekdayKey(today);
    const sessionKey = PLAN.week_template[weekdayKey];
    if (sessionKey === 'rest') return;

    const planned = PLAN.days[sessionKey] ?? [];
    const { weekNumber } = getProgramProgress(settings.startDate, today);

    try {
      const exercises: ExerciseLog[] = await Promise.all(
        planned.map(async (item) => {
          const lastSets = await storage.getLastPerformance(item.exerciseId);
          const target = parseRepTarget(item.reps);

          const sets: SetLog[] = Array.from({ length: item.sets }, (_, idx) => {
            const ref =
              lastSets?.[idx] ?? lastSets?.[lastSets.length - 1];
            return {
              weightKg: ref?.weightKg ?? 0,
              reps: ref?.reps ?? target.min,
              done: false,
            };
          });

          return {
            exerciseId: item.exerciseId,
            targetSets: item.sets,
            targetReps: item.reps,
            sets,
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
      setActivePlayerSession(newSession);
    } catch {
      setStorageError(true);
    }
  };

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-[#0B0B0F] text-[#F2F2F5] shadow-2xl">
      {storageError && (
        <div className="bg-red-500/20 px-4 py-2 text-center text-xs font-semibold text-red-300">
          {t('errors.storage')}
        </div>
      )}

      {activePlayerSession ? (
        <WorkoutPlayer
          initialSession={activePlayerSession}
          restSeconds={settings.restSeconds}
          onOpenExerciseDetail={setSelectedExercise}
          onCompleteSession={(completed) => {
            setActivePlayerSession(null);
            setSummarySession(completed);
            void refreshState();
          }}
          onExitToToday={() => {
            setActivePlayerSession(null);
            void refreshState();
          }}
          onStorageError={handleStorageError}
        />
      ) : summarySession ? (
        <FinishSummary
          session={summarySession}
          onBackToToday={() => {
            setSummarySession(null);
            setActiveTab('today');
            void refreshState();
          }}
        />
      ) : (
        <>
          <Header activeTab={activeTab} onSelectTab={setActiveTab} />

          <main>
            {activeTab === 'today' && (
              <Today
                settings={settings}
                inProgressSession={inProgressSession}
                todayCompletedSession={todayCompletedSession}
                onUpdateStartDate={handleUpdateStartDate}
                onSelectExercise={setSelectedExercise}
                onStartOrResumeWorkout={handleStartOrResumeWorkout}
              />
            )}
            {activeTab === 'plan' && (
              <Plan
                settings={settings}
                onSelectExercise={setSelectedExercise}
              />
            )}
            {activeTab === 'exercises' && (
              <Exercises onSelectExercise={setSelectedExercise} />
            )}
            {activeTab === 'progress' && (
              <Progress
                settings={settings}
                onUpdateRestSeconds={handleUpdateRestSeconds}
                onDataRestored={refreshState}
                onStorageError={handleStorageError}
              />
            )}
          </main>

          <TabBar activeTab={activeTab} onSelectTab={setActiveTab} />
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