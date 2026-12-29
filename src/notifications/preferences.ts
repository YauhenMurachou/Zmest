export type Channel = 'dialogs' | 'chat';
export type Preferences = Record<Channel, { sound: boolean; browser: boolean }>;

const keyFor = (userId: number) => `zmest:notifications:${userId}`;
const temporary = new Map<number, Preferences>();

export const getPreferences = (userId: number): Preferences => {
  const fallback = temporary.get(userId);
  if (fallback) {
    return fallback;
  }

  const defaults = {
    dialogs: { sound: true, browser: false },
    chat: { sound: false, browser: false },
  };
  try {
    // Respect users who muted notifications before separate controls existed.
    defaults.dialogs.sound = localStorage.getItem('isMuted') !== 'true';
    const raw = localStorage.getItem(keyFor(userId));
    if (!raw) {
      return defaults;
    }

    const saved = JSON.parse(raw);
    for (const channel of ['dialogs', 'chat'] as const) {
      for (const option of ['sound', 'browser'] as const) {
        const value = saved?.[channel]?.[option];
        if (typeof value === 'boolean') {
          defaults[channel][option] = value;
        }
      }
    }
  } catch {
    // Storage can be blocked or contain data from an older version.
  }
  return defaults;
};

export const setPreference = (
  userId: number,
  channel: Channel,
  option: 'sound' | 'browser',
  enabled: boolean
) => {
  const preferences = getPreferences(userId);
  const updated = {
    ...preferences,
    [channel]: { ...preferences[channel], [option]: enabled },
  };
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(updated));
    temporary.delete(userId);
    return true;
  } catch {
    temporary.set(userId, updated);
    return false;
  }
};

export const getPermission = () =>
  typeof Notification === 'function' &&
  typeof Notification.requestPermission === 'function'
    ? Notification.permission
    : 'unsupported';
