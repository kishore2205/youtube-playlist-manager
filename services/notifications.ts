import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure how notifications are shown when app is foregrounded
export function initNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function requestPermissionsAsync() {
  if (Platform.OS === 'web') {
    // Web uses the browser Notification API
    // The app checks for Notification permission elsewhere when needed
    return { granted: Notification.permission === 'granted' };
  }

  const perm = await Notifications.requestPermissionsAsync?.();
  // backwards-compat: some SDK shapes return { status }
  const status = perm?.granted ?? perm?.status === 'granted' ?? false;
  return { granted: status };
}

export async function scheduleLocalNotificationAsync(body: { title: string; body: string }, trigger: any) {
  // trigger can be a Date object or scheduling object accepted by expo-notifications
  const id = await Notifications.scheduleNotificationAsync({ content: { title: body.title, body: body.body }, trigger });
  return id as string;
}

export async function cancelScheduledNotificationAsync(id: string) {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (err) {
    // non-blocking
    console.warn('Failed to cancel scheduled notification', err);
  }
}

export async function getPendingScheduledNotificationsAsync() {
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (err) {
    return [] as any[];
  }
}

export default {
  initNotifications,
  requestPermissionsAsync,
  scheduleLocalNotificationAsync,
  cancelScheduledNotificationAsync,
  getPendingScheduledNotificationsAsync,
};
