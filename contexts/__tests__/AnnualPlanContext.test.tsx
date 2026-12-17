import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';
import AnnualPlanProvider, { useAnnualPlan } from '../AnnualPlanContext';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(() => Promise.resolve()) },
}));
jest.mock('../I18nContext', () => ({ useI18n: () => ({ annualPlan: [] }) }));

const getItem = AsyncStorage.getItem as jest.Mock;
const setItem = AsyncStorage.setItem as jest.Mock;
const saved = () => JSON.parse(setItem.mock.calls.at(-1)[1]);

let foreground: (state: string) => void;

const open = async () => {
  const { result } = await renderHook(() => useAnnualPlan(), { wrapper: AnnualPlanProvider });
  await act(async () => {});
  return result;
};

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
  const plan = await open();
  expect(plan.current.loaded).toBe(true);
  await act(async () => plan.current.start('january'));
  await act(async () => {
    plan.current.toggle(plan.current.current!, '01-01');
    plan.current.toggle(plan.current.current!, '01-02');
  });
  expect(saved()).toEqual([{ year: 2027, round: 1, startedOn: '2027-01-01', read: ['01-01', '01-02'] }]);
});

it('never saves when the marks could not be read', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  getItem.mockRejectedValue(new Error('storage'));
  const plan = await open();
  expect(plan.current.loaded).toBe(false);
  await act(async () => plan.current.start('today'));
  expect(setItem).not.toHaveBeenCalled();
});

it('moves to the new day when the app comes back', async () => {
  getItem.mockResolvedValue(null);
  const plan = await open();
  jest.setSystemTime(new Date(2027, 5, 2, 7));
  await act(async () => foreground('active'));
  expect(plan.current.today.getDate()).toBe(2);
});

it('moves to the new year when starting again after midnight on 31 December', async () => {
  jest.setSystemTime(new Date(2027, 11, 31, 23, 59));
  getItem.mockResolvedValue(JSON.stringify([{ year: 2027, round: 1, startedOn: '2027-01-01', read: [] }]));
  const plan = await open();
  expect(plan.current.current?.year).toBe(2027);
  jest.setSystemTime(new Date(2028, 0, 1, 0, 1));
  await act(async () => plan.current.startAgain());
  expect(plan.current.today.getFullYear()).toBe(2028);
  expect(plan.current.current).toBeUndefined();
});
