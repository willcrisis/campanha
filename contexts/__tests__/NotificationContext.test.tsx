import { act, renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import NotificationProvider, { useNotification } from '../NotificationContext';

jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { easConfig: { projectId: 'test' } } }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { MAX: 5 },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
}));

const mocked = Notifications as jest.Mocked<typeof Notifications>;
const ANDROID = { type: 'daily', hour: 6, minute: 30 };
const IOS = { type: 'calendar', repeats: true, dateComponents: { hour: 6, minute: 30 } };

const open = async (triggers: object[]) => {
  mocked.getAllScheduledNotificationsAsync.mockResolvedValue(
    triggers.map((trigger) => ({ identifier: 'saved', content: {}, trigger })) as never,
  );
  const { result } = await renderHook(() => useNotification(), { wrapper: NotificationProvider });
  await act(async () => {});
  return result;
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'info').mockImplementation(() => {});
  mocked.getPermissionsAsync.mockResolvedValue({ status: 'granted' } as never);
  mocked.getExpoPushTokenAsync.mockResolvedValue({ data: 'token' } as never);
  mocked.scheduleNotificationAsync.mockResolvedValue('new');
});

it.each([
  ['Android', ANDROID],
  ['iPhone', IOS],
])('remembers the saved time on %s', async (_, trigger) => {
  const notification = await open([trigger]);
  expect(notification.current.notificationTime).toEqual({ id: 'saved', hour: 6, minute: 30 });
});

it('stays off when nothing is scheduled', async () => {
  const notification = await open([]);
  expect(notification.current.notificationTime).toBeUndefined();
});

it('remembers the saved time without internet', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mocked.getExpoPushTokenAsync.mockRejectedValue(new Error('offline'));
  const notification = await open([ANDROID]);
  expect(notification.current.notificationTime?.hour).toBe(6);
});

it('replaces old notifications even when it does not know about them', async () => {
  const notification = await open([]);
  await act(async () => notification.current.scheduleNotification(7, 0));
  expect(mocked.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
  expect(mocked.cancelAllScheduledNotificationsAsync.mock.invocationCallOrder[0]).toBeLessThan(
    mocked.scheduleNotificationAsync.mock.invocationCallOrder[0],
  );
  expect(notification.current.notificationTime).toEqual({ id: 'new', hour: 7, minute: 0 });
});
