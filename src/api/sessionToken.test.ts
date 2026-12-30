import {
  clearSessionToken,
  getSessionToken,
  saveSessionToken,
  subscribeToSessionChange,
} from './sessionToken';

test('a change in another tab only ends the current stream for a shared login', () => {
  const notify = jest.fn();
  const storageChanged = () =>
    window.dispatchEvent(new StorageEvent('storage', { key: 'token' }));
  for (const remember of [true, false]) {
    saveSessionToken('first', remember);
    const stop = subscribeToSessionChange(notify);
    try {
      localStorage.setItem('token', 'second');
      storageChanged();
      expect(notify).toHaveBeenCalledTimes(remember ? 1 : 0);
    } finally {
      stop();
      clearSessionToken();
      notify.mockClear();
    }
    storageChanged();
    expect(notify).not.toHaveBeenCalled();
  }
});

test('blocked browser storage still allows a session until logout', () => {
  const blocked = () => {
    throw new DOMException('Storage unavailable', 'SecurityError');
  };
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
  try {
    expect(getSessionToken()).toBeNull();
    saveSessionToken('temporary', true);
    expect(getSessionToken()).toBe('temporary');
    clearSessionToken();
    expect(getSessionToken()).toBeNull();
  } finally {
    jest.restoreAllMocks();
    clearSessionToken();
  }
});
