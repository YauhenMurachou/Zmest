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
