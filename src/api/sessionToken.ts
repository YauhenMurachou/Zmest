const tokenKey = 'token';
const stores = ['sessionStorage', 'localStorage'] as const;
let temporaryToken: string | null = null;

export const getSessionToken = () => {
  if (temporaryToken) {
    return temporaryToken;
  }
  for (const key of stores) {
    try {
      const token = window[key].getItem(tokenKey);
      if (token) {
        return token;
      }
    } catch {
      // Privacy settings can block access to either storage area.
    }
  }
  return null;
};

export const clearSessionToken = () => {
  temporaryToken = null;
  for (const key of stores) {
    try {
      window[key].removeItem(tokenKey);
    } catch {
      // A blocked store must not prevent clearing the other one.
    }
  }
};

export const saveSessionToken = (token: string, rememberMe: boolean) => {
  clearSessionToken();
  try {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(tokenKey, token);
  } catch {
    // When storage is unavailable, the session ends on reload.
    temporaryToken = token;
  }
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
