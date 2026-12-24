import { Alert, Platform } from 'react-native';

/**
 * Cross-platform alert. React Native's Alert.alert is a no-op on web.
 */
export function showAlert(title, message, buttons = [{ text: 'OK' }]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = [title, message].filter(Boolean).join('\n\n');
  const confirmBtn = buttons.find((b) => b.style !== 'cancel') || buttons[buttons.length - 1];
  const cancelBtn = buttons.find((b) => b.style === 'cancel');

  if (cancelBtn && confirmBtn && confirmBtn !== cancelBtn) {
    const ok = typeof window !== 'undefined' ? window.confirm(text) : true;
    if (ok) confirmBtn.onPress?.();
    else cancelBtn.onPress?.();
    return;
  }

  if (typeof window !== 'undefined') {
    window.alert(text);
  }
  confirmBtn?.onPress?.();
}
