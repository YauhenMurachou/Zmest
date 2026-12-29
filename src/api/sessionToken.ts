const tokenKey = 'token';

export const getSessionToken = () =>
  sessionStorage.getItem(tokenKey) || localStorage.getItem(tokenKey);

export const clearSessionToken = () => {
  sessionStorage.removeItem(tokenKey);
  localStorage.removeItem(tokenKey);
};

export const saveSessionToken = (token: string, rememberMe: boolean) => {
  clearSessionToken();
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(tokenKey, token);
};

// A remembered login is shared by tabs. A tab with its own session stays independent.
export const subscribeToSessionChange = (onChange: () => void) => {
  const active = getSessionToken();
  const onStorage = (event: StorageEvent) => {
    if (
      (event.key === tokenKey || event.key === null) &&
      active !== getSessionToken()
    ) {
      onChange();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
};
