import { api, subscribeToSessionExpiry } from './api';
import { authApi } from './authApi';
import {
  clearSessionToken,
  getSessionToken,
  saveSessionToken,
} from './sessionToken';

const credentials = { email: 'user@example.com', password: 'synthetic' };

afterEach(() => {
  jest.restoreAllMocks();
  clearSessionToken();
});

test('accepts a header token only after a successful login and replaces the previous storage choice', async () => {
  saveSessionToken('old', true);
  jest.spyOn(api, 'post').mockResolvedValue({
    data: { resultCode: 0, data: { userId: 7 } },
    headers: { authorization: 'Bearer current' },
  });
  await authApi.login(credentials);
  expect(localStorage.getItem('token')).toBeNull();
  expect(sessionStorage.getItem('token')).toBe('current');
});

test('an unsuccessful result or missing token cannot create a session', async () => {
  jest
    .spyOn(api, 'post')
    .mockResolvedValueOnce({
      data: { resultCode: 1, data: {} },
      headers: { authorization: 'Bearer rejected' },
    })
    .mockResolvedValueOnce({
      data: { resultCode: 0, data: { userId: 7 } },
      headers: {},
    });
  await expect(authApi.login(credentials)).rejects.toMatchObject({
    key: 'login.invalidCredentials',
  });
  await expect(authApi.login(credentials)).rejects.toMatchObject({
    key: 'login.error',
  });
  expect(getSessionToken()).toBeNull();
});

test('only rejection of the active bearer token expires the session, and cleanup stops listening', async () => {
  const expired = jest.fn();
  const unsubscribe = subscribeToSessionExpiry(expired);
  const reject = (url: string, status: number, message: string) =>
    api.request({
      url,
      adapter: async (config) => {
        throw Object.assign(new Error('Request rejected'), {
          config,
          response: { status, data: { messages: [message] } },
        });
      },
    });

  saveSessionToken('current', false);
  try {
    await expect(
      reject('/auth/login', 401, 'Invalid email or password')
    ).rejects.toBeDefined();
    await expect(
      reject('/posts/1', 403, 'Permission denied')
    ).rejects.toBeDefined();
    expect(expired).not.toHaveBeenCalled();
    await expect(
      reject('/dialogs', 403, 'Invalid or expired token')
    ).rejects.toBeDefined();
    expect(expired).toHaveBeenCalledTimes(1);
    await expect(reject('/auth/me', 401, 'Unauthorized')).rejects.toBeDefined();
    expect(expired).toHaveBeenCalledTimes(2);
  } finally {
    unsubscribe();
  }
  await expect(reject('/auth/me', 401, 'Unauthorized')).rejects.toBeDefined();
  expect(expired).toHaveBeenCalledTimes(2);
});
