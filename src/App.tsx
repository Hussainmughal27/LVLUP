import { useEffect, useState } from 'react';
import { ExerciseDetailSheet } from './components/ExerciseDetailSheet';
import { Header } from './components/Header';
import { TabBar } from './components/TabBar';
import { Exercises } from './screens/Exercises';
import { Plan } from './screens/Plan';
import { Progress } from './screens/Progress';
import { Today } from './screens/Today';
import { getNextMondayISO, storage } from './storage';
import { Exercise, TabId, UserSettings } from './types/fitness';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [settings, setSettings] = useState<UserSettings>({
    startDate: getNextMondayISO(),
    locale: 'en',
  });
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null
  );

  useEffect(() => {
    storage.getSettings().then(setSettings);
  }, []);

  const handleUpdateStartDate = async (newDate: string) => {
    const updated: UserSettings = { ...settings, startDate: newDate };
    setSettings(updated);
    await storage.saveSettings(updated);
  };

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-[#0B0B0F] text-[#F2F2F5] shadow-2xl">
      <Header activeTab={activeTab} onSelectTab={setActiveTab} />

      <main>
        {activeTab === 'today' && (
          <Today
            settings={settings}
            onUpdateStartDate={handleUpdateStartDate}
            onSelectExercise={setSelectedExercise}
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
        {activeTab === 'progress' && <Progress />}
      </main>

      <TabBar activeTab={activeTab} onSelectTab={setActiveTab} />

      <ExerciseDetailSheet
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />
    </div>
  );
}

export default App;