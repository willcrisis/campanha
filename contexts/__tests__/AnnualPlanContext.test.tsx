import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import AnnualPlanProvider, { useAnnualPlan } from '../AnnualPlanContext';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- it ships without types
const { act, create } = require('react-test-renderer');

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(() => Promise.resolve()) },
}));
jest.mock('../I18nContext', () => ({ useI18n: () => ({ annualPlan: [] }) }));

const getItem = AsyncStorage.getItem as jest.Mock;
const setItem = AsyncStorage.setItem as jest.Mock;
const saved = () => JSON.parse(setItem.mock.calls.at(-1)[1]);

let plan: ReturnType<typeof useAnnualPlan>;
let foreground: (state: string) => void;

const Probe = ({ onChange }: { onChange: (value: typeof plan) => void }) => {
  const value = useAnnualPlan();
  useEffect(() => {
    onChange(value);
  });
  return null;
};

const open = () =>
  act(async () => {
    create(
      <AnnualPlanProvider>
        <Probe onChange={(value) => (plan = value)} />
      </AnnualPlanProvider>,
    );
  });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2027, 5, 1, 22) });
  setItem.mockReset().mockResolvedValue(undefined);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    foreground = listener as typeof foreground;
    return { remove: jest.fn() } as never;
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('starts, then keeps both of two quick taps', async () => {
  getItem.mockResolvedValue(null);
  await open();
  expect(plan.loaded).toBe(true);
  await act(async () => plan.start('january'));
  await act(async () => {
    plan.toggle(plan.current!, '01-01');
    plan.toggle(plan.current!, '01-02');
  });
  expect(saved()).toEqual([{ year: 2027, round: 1, startedOn: '2027-01-01', read: ['01-01', '01-02'] }]);
});

it('never saves when the marks could not be read', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  getItem.mockRejectedValue(new Error('storage'));
  await open();
  expect(plan.loaded).toBe(false);
  await act(async () => plan.start('today'));
  expect(setItem).not.toHaveBeenCalled();
});

it('moves to the new day when the app comes back', async () => {
  getItem.mockResolvedValue(null);
  await open();
  jest.setSystemTime(new Date(2027, 5, 2, 7));
  await act(async () => foreground('active'));
  expect(plan.today.getDate()).toBe(2);
});

it('moves to the new year when starting again after midnight on 31 December', async () => {
  jest.setSystemTime(new Date(2027, 11, 31, 23, 59));
  getItem.mockResolvedValue(JSON.stringify([{ year: 2027, round: 1, startedOn: '2027-01-01', read: [] }]));
  await open();
  expect(plan.current?.year).toBe(2027);
  jest.setSystemTime(new Date(2028, 0, 1, 0, 1));
  await act(async () => plan.startAgain());
  expect(plan.today.getFullYear()).toBe(2028);
  expect(plan.current).toBeUndefined();
});
