import {
  clearSessionToken,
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
