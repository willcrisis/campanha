import pt from '@/assets/data/ano-biblico.pt-br.json';
import {
  AnnualPlan,
  Reading,
  getCurrent,
  getDays,
  getHistory,
  getMissed,
  getNext,
  getTexts,
  parseReadings,
  startFirst,
  startNext,
  stopPlan,
  toDayKey,
  toggleDay,
} from '@/lib/annualPlan';

const plan = pt as AnnualPlan;
const on = (year: number, month: number, day: number) => new Date(year, month - 1, day);
const first = (startedOn: string | null, read: string[] = [], year = 2027): Reading => ({
  year,
  round: 1,
  startedOn,
  read,
});
const finished = first('2027-01-01', getDays(plan));

describe('days and texts', () => {
  it('lists the 365 days in order', () => {
    const days = getDays(plan);
    expect(days).toHaveLength(365);
    expect([days[0], days[58], days[59], days[364]]).toEqual(['01-01', '02-28', '03-01', '12-31']);
  });

  it('finds the texts of a day, with none for 29 February', () => {
    expect(getTexts(plan, toDayKey(on(2027, 1, 1)))).toEqual(['Gênesis 1 a 2', 'Mateus 1']);
    expect(getTexts(plan, toDayKey(on(2028, 2, 29)))).toBeUndefined();
  });

  it('uses the local date late at night', () => {
    expect(toDayKey(new Date(2027, 5, 1, 23, 59))).toBe('06-01');
  });
});

describe('missed days in the first reading', () => {
  it('has none before starting', () => {
    expect(getMissed(plan, undefined, on(2027, 6, 1))).toEqual([]);
    expect(getMissed(plan, first(null), on(2027, 6, 1))).toEqual([]);
  });

  it('counts from the start date, leaving out today', () => {
    expect(getMissed(plan, first('2027-06-01', ['06-02']), on(2027, 6, 4))).toEqual(['06-01', '06-03']);
    expect(getMissed(plan, first('2027-06-01'), on(2027, 6, 1))).toEqual([]);
  });

  it('counts from January when chosen', () => {
    expect(getMissed(plan, first('2027-01-01'), on(2027, 3, 1))).toHaveLength(59);
  });

  it('never counts 29 February', () => {
    expect(getMissed(plan, first('2028-02-28', [], 2028), on(2028, 3, 2))).toEqual(['02-28', '03-01']);
  });

  it('never counts past years', () => {
    expect(getMissed(plan, first('2027-01-01'), on(2028, 1, 5))).toEqual([]);
  });
});

describe('starting and stopping', () => {
  it('starts the first reading, keeping marks made before stopping', () => {
    const started = startFirst([], '2027-06-01');
    expect(started).toEqual([first('2027-06-01')]);
    const stopped = stopPlan(toggleDay(started, 2027, 1, '06-01'), 2027);
    expect(stopped).toEqual([first(null, ['06-01'])]);
    expect(getCurrent(stopped, on(2027, 6, 2))).toBeUndefined();
    expect(startFirst(stopped, '2027-01-01')).toEqual([first('2027-01-01', ['06-01'])]);
  });

  it('asks to start again each year and keeps the past year', () => {
    const readings = [first('2027-01-01', ['12-31'])];
    expect(getCurrent(readings, on(2027, 12, 31))).toEqual(readings[0]);
    expect(getCurrent(readings, on(2028, 1, 1))).toBeUndefined();
    expect(getHistory(readings, on(2028, 1, 1))).toEqual([first(null, [], 2028), readings[0]]);
  });

  it('keeps a stopped reading with marks in the history, but not an empty one', () => {
    const marked = first(null, ['01-01']);
    expect(getHistory([marked], on(2028, 5, 1))).toContainEqual(marked);
    expect(getHistory([first(null)], on(2028, 5, 1))).toEqual([first(null, [], 2028)]);
  });
});

describe('reading more than once a year', () => {
  it('only starts again after all 365 days are read', () => {
    const almost = [toggleDay([finished], 2027, 1, '03-10')[0]];
    expect(getNext(plan, almost[0])).toBe('03-10');
    expect(startNext(plan, almost, on(2027, 6, 30))).toBe(almost);
    expect(startNext(plan, [], on(2027, 6, 30))).toEqual([]);
  });

  it('starts a clean second reading from Genesis, with nothing missed', () => {
    expect(getNext(plan, finished)).toBeUndefined();
    const readings = startNext(plan, [finished], on(2027, 6, 30));
    const second = getCurrent(readings, on(2027, 7, 20))!;
    expect(second).toEqual({ year: 2027, round: 2, startedOn: '2027-06-30', read: [] });
    expect(getNext(plan, second)).toBe('01-01');
    expect(getMissed(plan, second, on(2027, 7, 20))).toEqual([]);
    expect(getHistory(readings, on(2027, 7, 20))).toEqual([second, finished]);
  });

  it('marks only the chosen reading', () => {
    const readings = toggleDay(startNext(plan, [finished], on(2027, 6, 30)), 2027, 2, '01-01');
    expect(readings.map((reading) => reading.read.length)).toEqual([365, 1]);
    expect(getNext(plan, readings[1])).toBe('01-02');
  });
});

describe('marks and saved data', () => {
  it('checks and unchecks without changing the original', () => {
    const readings = [first('2027-01-01')];
    const marked = toggleDay(readings, 2027, 1, '01-02');
    expect(marked[0].read).toEqual(['01-02']);
    expect(toggleDay(marked, 2027, 1, '01-02')[0].read).toEqual([]);
    expect(readings[0].read).toEqual([]);
  });

  it.each([null, '', 'not json', 'null', '{}', '3', '[null, 1, {"year":"x"}]'])('reads %p as empty', (raw) => {
    expect(parseReadings(raw)).toEqual([]);
  });

  it('keeps the good readings when one is damaged', () => {
    expect(parseReadings(JSON.stringify([finished, { year: 2028 }]))).toEqual([finished]);
  });

  it('keeps the good marks of a partly damaged reading', () => {
    const raw = '[{"year":2027,"round":1,"read":["01-01",null,"01-02"]}]';
    expect(parseReadings(raw)).toEqual([first(null, ['01-01', '01-02'])]);
  });

  it('leaves out years ahead, from a phone with the wrong date', () => {
    const ahead = first('2028-01-01', ['01-01'], 2028);
    expect(getHistory([ahead], on(2027, 5, 1))).toEqual([first(null)]);
  });

  it('reads back what was saved', () => {
    const readings = [finished, first(null, ['01-01'], 2028)];
    expect(parseReadings(JSON.stringify(readings))).toEqual(readings);
  });
});
