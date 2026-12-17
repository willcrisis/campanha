import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, PropsWithChildren, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { format } from 'date-fns';
import { getCurrent, parseReadings, Reading, startFirst, startNext, stopPlan, toggleDay } from '@/lib/annualPlan';
import { useI18n } from './I18nContext';

const STORAGE_KEY = 'annualPlan';

type AnnualPlanContextType = {
  /** False until the saved marks are read. Show no actions before that. */
  loaded: boolean;
  today: Date;
  readings: Reading[];
  current: Reading | undefined;
  toggle: (reading: Reading, day: string) => void;
  start: (from: 'today' | 'january') => void;
  startAgain: () => void;
  stop: () => void;
};

const AnnualPlanContext = createContext<AnnualPlanContextType>(undefined as never);

const AnnualPlanProvider = ({ children }: PropsWithChildren<unknown>) => {
  const { annualPlan } = useI18n();
  const [loaded, setLoaded] = useState(false);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [today, setToday] = useState(() => new Date());
  // Always the latest marks, so two quick taps build on each other.
  const latest = useRef<Reading[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        latest.current = parseReadings(raw);
        setReadings(latest.current);
        setLoaded(true);
      })
      // Stays not loaded, so nothing can overwrite marks that could not be read.
      .catch((error) => console.error(error));
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(new Date());
    });
    return () => subscription.remove();
  }, []);

  const update = (change: (readings: Reading[]) => Reading[]) => {
    if (!loaded) return;
    latest.current = change(latest.current);
    setReadings(latest.current);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latest.current)).catch((error) => console.error(error));
  };

  const toggle = (reading: Reading, day: string) =>
    update((items) => toggleDay(items, reading.year, reading.round, day));

  const start = (from: 'today' | 'january') => {
    const now = new Date();
    setToday(now);
    update((items) => startFirst(items, format(now, from === 'today' ? 'yyyy-MM-dd' : "yyyy-'01-01'")));
  };

  const startAgain = () => {
    const now = new Date();
    setToday(now);
    update((items) => startNext(annualPlan, items, now));
  };

  const stop = () => update((items) => stopPlan(items, today.getFullYear()));

  return (
    <AnnualPlanContext.Provider
      value={{
        loaded,
        today,
        readings,
        current: getCurrent(readings, today),
        toggle,
        start,
        startAgain,
        stop,
      }}
    >
      {children}
    </AnnualPlanContext.Provider>
  );
};

export const useAnnualPlan = () => useContext(AnnualPlanContext);

export default AnnualPlanProvider;
