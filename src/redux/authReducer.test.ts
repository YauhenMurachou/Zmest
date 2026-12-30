import { QueryClient } from '@tanstack/react-query';

import { api, subscribeToSessionExpiry } from 'src/api/api';
import { dialogsApi } from 'src/api/dialogsApi';
import {
  clearSessionToken,
  getSessionToken,
  saveSessionToken,
} from 'src/api/sessionToken';
import { queryKeys } from 'src/lib/react-query/queryKeys';

import {
  authActions,
  clearSession,
  logoutDataThunkCreator,
  setUserDataThunkCreator,
} from './authReducer';
import { allDialogsGet, getDialogsAction } from './dialogsReducer';
import store from './redux-store';

let client: QueryClient;

beforeEach(() => {
  client = new QueryClient();
  saveSessionToken('active', true);
  store.dispatch(authActions.setUserDataActionCreator(7, null, 'Ada', true));
});

afterEach(() => {
  clearSessionToken();
  client.clear();
  store.dispatch(authActions.endSession());
  jest.restoreAllMocks();
});

test('a temporary outage preserves the remembered token for retry, an expired token is removed', async () => {
  jest
    .spyOn(api, 'get')
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } })
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 403 } });
  await expect(
    store.dispatch(setUserDataThunkCreator(client))
  ).rejects.toBeDefined();
  expect(getSessionToken()).toBe('active');
  await store.dispatch(setUserDataThunkCreator(client));
  expect(getSessionToken()).toBeNull();
  expect(store.getState().auth.isAuth).toBe(false);
});

test('logout clears account data and tokens even when the logout request fails', async () => {
  jest.spyOn(api, 'post').mockRejectedValueOnce(new Error('Network Error'));
  store.dispatch(authActions.setAvatarActionCreator('old.webp'));
  client.setQueryData(queryKeys.auth.me, { id: 7 });
  await store.dispatch(logoutDataThunkCreator(client));
  expect(store.getState().auth.isAuth).toBe(false);
  expect(store.getState().auth.ownerAvatar).toBeFalsy();
  expect(client.getQueryData(queryKeys.auth.me)).toBeUndefined();
  expect(getSessionToken()).toBeNull();
});

test('expiry during a protected read clears old dialogs and leaves one watcher for the next login', async () => {
  const previous = {
    id: 1,
    userId: 2,
    userName: 'Alex',
    newMessages: 1,
    photos: { small: null, large: null },
  };
  store.dispatch(allDialogsGet([previous]));
  const unsubscribe = subscribeToSessionExpiry(() =>
    store.dispatch(clearSession(client))
  );
  const read = jest
    .spyOn(dialogsApi, 'getAllDialogs')
    .mockImplementationOnce(() =>
      api
        .get('/dialogs', {
          adapter: async (config) => {
            throw Object.assign(new Error('Expired'), {
              config,
              response: {
                status: 403,
                data: { messages: ['Invalid or expired token'] },
              },
            });
          },
        })
        .then(() => [])
    )
    .mockResolvedValue([]);
  try {
    store.dispatch(getDialogsAction());
    await expect(read.mock.results[0].value).rejects.toThrow('Expired');
    expect(store.getState().dialogs.dialogs).toEqual([]);
    expect(store.getState().auth.isAuth).toBe(false);

    store.dispatch(authActions.setUserDataActionCreator(8, null, 'Pat', true));
    store.dispatch(getDialogsAction());
    expect(read).toHaveBeenCalledTimes(2);
  } finally {
    unsubscribe();
  }
});

test('a late rejection or logout from an old session leaves the next account signed in', async () => {
  jest
    .spyOn(api, 'get')
    .mockRejectedValue({ isAxiosError: true, response: { status: 403 } });
  jest.spyOn(api, 'post').mockResolvedValue({ data: { resultCode: 0 } });
  const restore = store.dispatch(setUserDataThunkCreator(client));
  const logout = store.dispatch(logoutDataThunkCreator(client));
  saveSessionToken('replacement', true);
  store.dispatch(authActions.setUserDataActionCreator(8, null, 'Pat', true));
  await Promise.all([restore, logout]);
  expect(getSessionToken()).toBe('replacement');
  expect(store.getState().auth.userId).toBe(8);
});
