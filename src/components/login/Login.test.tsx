import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, screen } from '@testing-library/react';
import { Root, createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Switch } from 'react-router-dom';

import App from 'src/App';
import { api } from 'src/api/api';
import { clearSessionToken } from 'src/api/sessionToken';
import i18n from 'src/i18n';
import { queryKeys } from 'src/lib/react-query/queryKeys';
import { appReducer } from 'src/redux/appReducer';
import { authReducer } from 'src/redux/authReducer';

import Login from './Login';

const email = 'longer.than.thirty.five.characters@example.com';
const password = 'a synthetic passphrase for testing';
const username = 'Ганна М.';
const identity = { id: 7, login: username, email };
const session = {
  data: { resultCode: 0, data: { userId: 7, token: 'test-token' } },
  headers: { authorization: 'Bearer test-token' },
};

let root: Root;
let container: HTMLDivElement;
let client: QueryClient;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await i18n.changeLanguage('en');
  client = new QueryClient({
    defaultOptions: { mutations: { retry: 1, retryDelay: 0 } },
  });
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  client.clear();
  clearSessionToken();
  jest.restoreAllMocks();
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

const mount = async () => {
  const store = configureStore({
    reducer: combineReducers({ auth: authReducer }),
  });
  await act(async () => {
    root.render(
      <Provider store={store}>
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={['/login']}>
            <Switch>
              <Route path="/login" component={Login} />
              <Route path="/Profile/7">Profile opened</Route>
            </Switch>
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
  });
  return store;
};

const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

const fill = async (label: string, value: string) => {
  await act(async () => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  });
};

test('opening a private dialog signed out shows login without fetching private data', async () => {
  const get = jest
    .spyOn(api, 'get')
    .mockRejectedValue(new Error('Unexpected request'));
  const store = configureStore({
    reducer: combineReducers({ auth: authReducer, appReducer }),
  });
  await act(async () => {
    root.render(
      <Provider store={store}>
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={['/Dialogs/7']}>
            <App />
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
  });
  screen.getByRole('heading', { name: 'Welcome back' });
  expect(get).not.toHaveBeenCalled();
});

test('signup confirms account creation, then login verifies the session once before redirecting', async () => {
  const post = jest
    .spyOn(api, 'post')
    .mockResolvedValueOnce({
      data: { resultCode: 0, data: { user: { id: 7, email, username } } },
    })
    .mockResolvedValueOnce(session);
  const get = jest
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: { resultCode: 0, data: identity } })
    .mockResolvedValueOnce({ data: { photos: { small: null } } });
  const store = await mount();
  await click('Sign up');
  await fill('Email address', email);
  await fill('Username', '  ' + username + '  ');
  await fill('Password', password);
  await click('Sign up');

  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith('/auth/register', {
    email,
    username,
    password,
  });
  expect(get).not.toHaveBeenCalled();
  expect(screen.getByRole('status').textContent).toMatch(/Account created/);
  expect(screen.getByDisplayValue(email)).toBe(
    screen.getByLabelText('Email address')
  );
  expect(screen.queryByDisplayValue(password)).toBeNull();
  expect(screen.getByLabelText('Password').getAttribute('autocomplete')).toBe(
    'current-password'
  );
  await fill('Password', password);
  await click('Log in');

  screen.getByText('Profile opened');
  expect(post).toHaveBeenCalledTimes(2);
  expect(get.mock.calls.map(([url]) => url)).toEqual([
    '/auth/me',
    '/profile/7',
  ]);
  expect(store.getState().auth).toMatchObject({
    isAuth: true,
    userId: 7,
    login: username,
  });
  expect(client.getQueryData(queryKeys.auth.me)).toMatchObject(identity);
  expect(sessionStorage.getItem('token')).toBe('test-token');
  expect(localStorage.getItem('token')).toBeNull();
});

test('slow login shows the wake-up status without replaying credentials', async () => {
  jest.useFakeTimers();
  try {
    const post = jest
      .spyOn(api, 'post')
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Offline')), 5000)
          )
      );
    await mount();
    await fill('Email address', email);
    await fill('Password', password);
    await click('Log in');
    expect(screen.queryByRole('status')).toBeNull();
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    screen.getByText('Waking up the server…');
    await act(async () => {
      jest.advanceTimersByTime(3500);
    });
    expect(screen.queryByRole('status')).toBeNull();
    screen.getByRole('alert');
    expect(post).toHaveBeenCalledTimes(1);
    screen.getByDisplayValue(email);
  } finally {
    jest.useRealTimers();
  }
});

test('a 401 leaves the form editable and retrying with Remember me stores only the session token', async () => {
  const post = jest
    .spyOn(api, 'post')
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } })
    .mockResolvedValueOnce(session);
  jest
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: { resultCode: 0, data: identity } })
    .mockResolvedValueOnce({ data: { photos: { small: null } } });
  await mount();
  await fill('Email address', email);
  await fill('Password', 'wrong');
  await click('Log in');
  expect(post).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert').textContent).toMatch(
    /Incorrect email or password/
  );
  screen.getByDisplayValue('wrong');
  expect(screen.getByLabelText('Password').hasAttribute('disabled')).toBe(
    false
  );

  await fill('Password', password);
  expect(screen.queryByRole('alert')).toBeNull();
  await act(async () => {
    fireEvent.click(screen.getByLabelText('Remember me'));
  });
  await click('Log in');
  screen.getByText('Profile opened');
  expect(localStorage.getItem('token')).toBe('test-token');
  expect(sessionStorage.getItem('token')).toBeNull();
});

test('registration maps a conflict to the field without retrying or exposing the database error', async () => {
  const post = jest.spyOn(api, 'post').mockRejectedValue({
    isAxiosError: true,
    response: {
      status: 400,
      data: {
        resultCode: 1,
        messages: [
          'duplicate key value violates unique constraint "users_username_key"',
        ],
      },
    },
  });
  await mount();
  await click('Sign up');
  await fill('Username', username);
  await fill('Email address', email);
  await fill('Password', password);
  await click('Sign up');
  expect(post).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Username').getAttribute('aria-invalid')).toBe(
    'true'
  );
  screen.getByText('This username is already taken.');
  expect(screen.queryByText(/users_username_key/)).toBeNull();
  screen.getByDisplayValue(password);
});

test('validation and the password toggle follow the current language without losing input', async () => {
  await mount();
  await click('Sign up');
  await fill('Password', 'short');
  await click('Show password');
  expect(screen.getByLabelText('Password').getAttribute('type')).toBe('text');
  await click('Sign up');
  screen.getByText('Use at least 6 characters.');
  await act(async () => {
    await i18n.changeLanguage('by');
  });
  screen.getByText('Выкарыстайце не менш за 6 сімвалаў.');
  await click('Схаваць пароль');
  expect(screen.getByDisplayValue('short').getAttribute('type')).toBe(
    'password'
  );
  await click('Выбярыце мову');
  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Руская' }));
  });
  screen.getByText('Используйте не менее 6 символов.');
  expect(screen.getByLabelText('Пароль')).toBe(
    screen.getByDisplayValue('short')
  );
  expect(document.documentElement.lang).toBe('ru');
  expect(localStorage.getItem('i18nextLng')).toBe('ru');
  await click('Выбрать язык');
  expect(
    screen.getAllByRole('menuitem').map((item) => item.textContent)
  ).toEqual(['Английский', 'Белорусский', 'Русский']);
});

test('a failed identity check does not redirect or leave a partial session', async () => {
  jest.spyOn(api, 'post').mockResolvedValueOnce(session);
  jest.spyOn(api, 'get').mockRejectedValueOnce(new Error('Network Error'));
  const store = await mount();
  await fill('Email address', email);
  await fill('Password', password);
  await click('Log in');
  expect(screen.getByRole('alert').textContent).toMatch(/Couldn’t log in/);
  expect(store.getState().auth.isAuth).toBeFalsy();
  expect(sessionStorage.getItem('token')).toBeNull();
  expect(client.getQueryData(queryKeys.auth.me)).toBeUndefined();
});

test('registration counts UTF-8 bytes without blocking an existing login', async () => {
  const post = jest.spyOn(api, 'post').mockRejectedValue(new Error('Offline'));
  const long = 'я'.repeat(37);
  await mount();
  await click('Sign up');
  await fill('Username', username);
  await fill('Email address', email);
  await fill('Password', long);
  await click('Sign up');
  screen.getByText(/at most 72 bytes/);
  expect(post).not.toHaveBeenCalled();
  await click('Log in');
  await fill('Email address', email);
  await fill('Password', long);
  await click('Log in');
  expect(post).toHaveBeenCalledTimes(1);
});
