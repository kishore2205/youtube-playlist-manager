import { Alert } from 'react-native';

function toSafeString(value: any): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  try {
    // Arrays and objects -> pretty JSON so it's readable in alert
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function showAlert(title: string, message?: any, buttons?: any) {
  const msg = toSafeString(message ?? '');
  try {
    // Delegate to RN Alert
    Alert.alert(title, msg, buttons);
  } catch (e) {
    // Fallback: ensure we always pass strings
    Alert.alert(title, String(msg));
  }
}
