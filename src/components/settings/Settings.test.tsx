import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { act, fireEvent, screen } from '@testing-library/react';
import { Root, createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Switch } from 'react-router-dom';

import { ResultCodeEnum } from 'src/api/api';
import { profileApi } from 'src/api/profileApi';
import i18n from 'src/i18n';
import { authActions, authReducer } from 'src/redux/authReducer';
import {
  profileActions,
  profilePageReducer,
} from 'src/redux/profilePageReducer';

import Settings from './Settings';

const profile = {
  userId: 7,
  fullName: 'Alex',
  aboutMe: '',
  contacts: {
    facebook: null,
    github: null,
    instagram: null,
    mainLink: null,
    twitter: null,
    vk: null,
    website: null,
    youtube: null,
  },
  lookingForAJob: false,
  lookingForAJobDescription: '',
  photos: { small: null, large: null },
};

let root: Root;
let container: HTMLDivElement;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await i18n.changeLanguage('en');
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

const mount = async (signedIn = true) => {
  const store = configureStore({
    reducer: combineReducers({
      auth: authReducer,
      profilePage: profilePageReducer,
    }),
  });
  if (signedIn) {
    store.dispatch(authActions.setUserDataActionCreator(7, null, 'Alex', true));
  }
  store.dispatch(
    profileActions.setUserProfileActionCreator({
      ...profile,
      userId: 8,
      fullName: 'Other profile',
    })
  );

  await act(async () => {
    root.render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/Settings']}>
          <Switch>
            <Route path="/Login">Sign in</Route>
            <Route path="/Settings" component={Settings} />
          </Switch>
        </MemoryRouter>
      </Provider>
    );
  });
  return store;
};

test('opens the owner’s form directly, keeps a failed draft and commits only after success', async () => {
  const read = jest.spyOn(profileApi, 'getProfile').mockResolvedValue(profile);
  const write = jest
    .spyOn(profileApi, 'editProfileInfo')
    .mockResolvedValueOnce({
      resultCode: ResultCodeEnum.Error,
      messages: [],
      data: {},
    })
    .mockResolvedValueOnce({
      resultCode: ResultCodeEnum.Success,
      messages: [],
      data: {},
    });
  const store = await mount();
  const fullName = screen.getByLabelText('Full name');
  const save = screen.getByRole('button', { name: 'Save changes' });
  expect(read).toHaveBeenCalledWith(7);
  expect(screen.getByDisplayValue('Alex')).toBe(fullName);
  expect(save.hasAttribute('disabled')).toBe(true);
  await act(async () => {
    fireEvent.change(fullName, { target: { value: 'Alex M' } });
    fireEvent.change(screen.getByLabelText('GitHub'), {
      target: { value: 'github.com/alex' },
    });
  });
  await act(async () => {
    fireEvent.click(save);
  });
  expect(screen.getByRole('alert').textContent).toMatch(/couldn’t save/i);
  expect(store.getState().auth.login).toBe('Alex');
  expect(screen.getByDisplayValue('Alex M')).toBe(fullName);
  await act(async () => {
    fireEvent.click(save);
  });
  expect(write).toHaveBeenCalledTimes(2);
  expect(write.mock.calls[1][0]).not.toHaveProperty('photos');
  expect(write.mock.calls[1][0]).not.toHaveProperty('userId');
  expect(store.getState().profilePage.profile?.contacts.github).toBe(
    'github.com/alex'
  );
  expect(store.getState().auth.login).toBe('Alex M');
  expect(screen.getByDisplayValue('Alex M')).toBe(fullName);
  expect(save.hasAttribute('disabled')).toBe(true);
});

test('shows server errors on the affected fields and keeps rejected edits out of Redux', async () => {
  jest.spyOn(profileApi, 'getProfile').mockResolvedValue(profile);
  const nameError = 'Username is already taken';
  const linkError = 'Invalid URL for contacts.github';
  jest
    .spyOn(profileApi, 'editProfileInfo')
    .mockResolvedValueOnce({
      resultCode: ResultCodeEnum.Error,
      messages: [nameError, linkError],
      data: {},
    })
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 400, data: { message: 'Invalid fullName' } },
    });
  const store = await mount();
  const name = screen.getByLabelText('Full name');
  const github = screen.getByLabelText('GitHub');
  const save = screen.getByRole('button', { name: 'Save changes' });

  await act(async () => {
    fireEvent.change(name, { target: { value: 'Alex M' } });
    fireEvent.change(github, { target: { value: 'github.com/alex' } });
  });
  await act(async () => {
    fireEvent.click(save);
  });
  expect(screen.getByRole('alert').textContent).toBe(
    `${nameError} ${linkError}`
  );
  expect(name.getAttribute('aria-describedby')).toBe(
    screen.getByText(nameError).id
  );
  expect(github.getAttribute('aria-describedby')).toBe(
    screen.getByText(linkError).id
  );
  expect(save.hasAttribute('disabled')).toBe(true);

  await act(async () => {
    fireEvent.change(name, { target: { value: 'Alex N' } });
    fireEvent.change(github, { target: { value: '' } });
  });
  expect(screen.queryByRole('alert')).toBeNull();
  expect(save.hasAttribute('disabled')).toBe(false);
  await act(async () => {
    fireEvent.click(save);
  });
  expect(screen.getByRole('alert').textContent).toBe('Invalid fullName');
  expect(name.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByDisplayValue('Alex N')).toBe(name);
  expect(store.getState().auth.login).toBe('Alex');
  expect(store.getState().profilePage.profile).toEqual(profile);
});

test('allows retry without exposing a previously viewed profile', async () => {
  jest
    .spyOn(profileApi, 'getProfile')
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(profile);
  await mount();
  expect(screen.queryByRole('textbox')).toBeNull();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  });
  expect(screen.getByDisplayValue('Alex')).toBe(
    screen.getByLabelText('Full name')
  );
});

test('redirects signed-out visitors without fetching a profile', async () => {
  const read = jest.spyOn(profileApi, 'getProfile');
  await mount(false);
  expect(screen.getByText('Sign in')).toBeTruthy();
  expect(read).not.toHaveBeenCalled();
});
