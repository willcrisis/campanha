import { format } from 'date-fns';

/** 12 months of days, each day [Old Testament, New Testament]. */
export type AnnualPlan = [string, string][][];

/** One pass through the plan. `round` 1 follows the calendar, later ones go at the person's own pace. */
export type Reading = {
  year: number;
  round: number;
  /** yyyy-MM-dd, or null when not started or stopped. */
  startedOn: string | null;
  /** Days already read, as MM-dd. */
  read: string[];
};

const pad = (value: number) => String(value).padStart(2, '0');

/** Local date as MM-dd. */
export const toDayKey = (date: Date) => format(date, 'MM-dd');

const toDateKey = (date: Date) => format(date, 'yyyy-MM-dd');

/** Keeps whatever is usable, so one damaged value does not cost the other marks. */
const toReading = (value: any): Reading[] => {
  if (!Number.isInteger(value?.year) || !Number.isInteger(value?.round) || !Array.isArray(value.read)) return [];
  const { year, round, startedOn, read } = value;
  return [
    {
      year,
      round,
      startedOn: typeof startedOn === 'string' ? startedOn : null,
      read: read.filter((day: unknown) => typeof day === 'string'),
    },
  ];
};

export const parseReadings = (raw: string | null): Reading[] => {
  try {
    const value = JSON.parse(raw ?? '[]');
    return Array.isArray(value) ? value.flatMap(toReading) : [];
  } catch {
    return [];
  }
};

export const getDays = (plan: AnnualPlan) =>
  plan.flatMap((days, month) => days.map((_, index) => `${pad(month + 1)}-${pad(index + 1)}`));

export const getTexts = (plan: AnnualPlan, day: string): [string, string] | undefined => {
  const [month, date] = day.split('-').map(Number);
  return plan[month - 1]?.[date - 1];
};

export const getCurrent = (readings: Reading[], today: Date) =>
  readings
    .filter((reading) => reading.year === today.getFullYear() && reading.startedOn)
    .sort((a, b) => b.round - a.round)[0] as Reading | undefined;

export const getMissed = (plan: AnnualPlan, reading: Reading | undefined, today: Date) => {
  if (!reading?.startedOn || reading.round !== 1 || reading.year !== today.getFullYear()) return [];
  const { year, startedOn, read } = reading;
  const todayKey = toDayKey(today);
  return getDays(plan).filter((day) => day < todayKey && `${year}-${day}` >= startedOn && !read.includes(day));
};

/** First unread day, or undefined when everything was read. */
export const getNext = (plan: AnnualPlan, reading: Reading) => getDays(plan).find((day) => !reading.read.includes(day));

export const toggleDay = (readings: Reading[], year: number, round: number, day: string) =>
  readings.map((reading) => {
    if (reading.year !== year || reading.round !== round) return reading;
    const { read } = reading;
    return { ...reading, read: read.includes(day) ? read.filter((item) => item !== day) : [...read, day] };
  });

/** Starts round 1 of the year in `startedOn`, keeping any marks it already has. */
export const startFirst = (readings: Reading[], startedOn: string): Reading[] => {
  const year = Number(startedOn.slice(0, 4));
  const isFirst = (reading: Reading) => reading.year === year && reading.round === 1;
  if (!readings.some(isFirst)) return [...readings, { year, round: 1, startedOn, read: [] }];
  return readings.map((reading) => (isFirst(reading) ? { ...reading, startedOn } : reading));
};

/** Starts another round, only when the current one is complete. */
export const startNext = (plan: AnnualPlan, readings: Reading[], today: Date): Reading[] => {
  const current = getCurrent(readings, today);
  if (!current || getNext(plan, current)) return readings;
  return [...readings, { year: current.year, round: current.round + 1, startedOn: toDateKey(today), read: [] }];
};

export const stopPlan = (readings: Reading[], year: number) =>
  readings.map((reading) => (reading.year === year && reading.round === 1 ? { ...reading, startedOn: null } : reading));

/** Readings to list in the menu, newest first. Always includes the current year. */
export const getHistory = (readings: Reading[], today: Date): Reading[] => {
  const year = today.getFullYear();
  const shown = readings.filter(
    (reading) => reading.year === year || (reading.year < year && (reading.startedOn || reading.read.length)),
  );
  const current = shown.some((reading) => reading.year === year) ? [] : [{ year, round: 1, startedOn: null, read: [] }];
  return [...shown, ...current].sort((a, b) => b.year - a.year || b.round - a.round);
};
